const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { prisma } = require('../config/db');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt');
const { sanitizeUser } = require('../utils/slug');
const { logAdminActivity } = require('../utils/activityLog');
const { sendPasswordResetEmail, sendWelcomeEmail } = require('../services/emailService');

async function getOrCreateRole(name, description) {
  let role = await prisma.role.findUnique({ where: { name } });
  if (!role) {
    role = await prisma.role.create({ data: { name, description } });
  }
  return role;
}

async function mergeGuestCartToUser(sessionId, userId) {
  if (!sessionId || !userId) return;
  const guestCart = await prisma.cart.findUnique({
    where: { sessionId },
    include: { items: true },
  });
  if (!guestCart || guestCart.items.length === 0) return;

  let userCart = await prisma.cart.findFirst({ where: { userId } });
  if (!userCart) {
    userCart = await prisma.cart.create({ data: { userId } });
  }

  for (const item of guestCart.items) {
    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: userCart.id,
        productId: item.productId,
        variantId: item.variantId,
      },
    });
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + item.quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        },
      });
    }
  }
  await prisma.cart.delete({ where: { id: guestCart.id } }).catch(() => {});
}

async function register(req, res, next) {
  try {
    const { fullName, email, phone, password } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    const customerRole = await getOrCreateRole('CUSTOMER', 'Standard storefront customer');
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone: phone || null,
        passwordHash,
        roleId: customerRole.id,
        lastLoginAt: new Date(),
      },
      include: { role: true },
    });

    const sessionId = req.cookies?.zubys_cart_sid || req.headers['x-cart-session'];
    if (sessionId) await mergeGuestCartToUser(sessionId, user.id);

    const token = signToken({ userId: user.id, role: user.role.name });
    setAuthCookie(res, token);

    // Send branded welcome email (logged in email_logs)
    sendWelcomeEmail(user).catch(() => {});

    return res.status(201).json({
      message: 'Account created successfully.',
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been deactivated. Please contact support.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const sessionId = req.cookies?.zubys_cart_sid || req.headers['x-cart-session'];
    if (sessionId) await mergeGuestCartToUser(sessionId, user.id);

    const token = signToken({ userId: user.id, role: user.role.name });
    setAuthCookie(res, token);

    return res.json({
      message: 'Signed in successfully.',
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }
    if (!['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(user.role?.name)) {
      return res.status(403).json({ message: 'Administrator access is required for this portal.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'This administrator account is inactive.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signToken({ userId: user.id, role: user.role.name });
    setAuthCookie(res, token);
    await logAdminActivity({ userId: user.id, action: 'ADMIN_LOGIN', entityType: 'USER', entityId: user.id, req });

    return res.json({
      message: 'Administrator signed in.',
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    next(err);
  }
}

async function getAdminSetupStatus(_req, res, next) {
  try {
    const adminCount = await prisma.user.count({
      where: { role: { name: { in: ['ADMIN', 'SUPER_ADMIN'] } } },
    });
    res.json({ hasAdmin: adminCount > 0 });
  } catch (err) {
    next(err);
  }
}

async function setupInitialAdmin(req, res, next) {
  try {
    const existingAdmin = await prisma.user.count({
      where: { role: { name: { in: ['ADMIN', 'SUPER_ADMIN'] } } },
    });
    if (existingAdmin > 0) {
      return res.status(403).json({ message: 'Initial administrator account has already been configured.' });
    }
    const { fullName, email, phone, password } = req.body;
    const superAdminRole = await getOrCreateRole('SUPER_ADMIN', 'Full platform administrator');
    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.user.create({
      data: {
        fullName,
        email,
        phone: phone || null,
        passwordHash,
        roleId: superAdminRole.id,
        emailVerified: true,
        lastLoginAt: new Date(),
      },
      include: { role: true },
    });

    const token = signToken({ userId: admin.id, role: admin.role.name });
    setAuthCookie(res, token);
    await logAdminActivity({ userId: admin.id, action: 'INITIAL_ADMIN_SETUP', entityType: 'USER', entityId: admin.id, req });

    return res.status(201).json({
      message: 'Initial administrator account created successfully.',
      user: sanitizeUser(admin),
      token,
    });
  } catch (err) {
    next(err);
  }
}

async function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully.' });
}

async function me(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

async function updateProfile(req, res, next) {
  try {
    const { fullName, phone, whatsapp } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        fullName,
        phone: phone || null,
        whatsapp: whatsapp || null,
      },
      include: { role: true },
    });
    res.json({ message: 'Profile updated successfully.', user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!valid) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    // Always return a generic success message to prevent email enumeration
    if (!user) {
      return res.json({
        message: 'If an account with that email exists, a password reset link has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}`;
    const emailResult = await sendPasswordResetEmail(user, resetUrl);

    const response = {
      message: 'If an account with that email exists, a password reset link has been sent to your email.',
    };
    if (!emailResult.ok && process.env.NODE_ENV !== 'production') {
      console.info(`[DEV PASSWORD RESET] Email: ${email} | Reset URL: ${resetUrl}`);
      response.devNotice = 'SMTP is not active yet — reset email was logged under Admin > Email & SMTP (Failed) so you can configure SMTP and click Resend.';
    }
    res.json(response);
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    res.json({ message: 'Your password has been reset. You can now sign in.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  adminLogin,
  getAdminSetupStatus,
  setupInitialAdmin,
  logout,
  me,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};
