#!/usr/bin/env node
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const readline = require('readline');
const bcrypt = require('bcryptjs');
const { prisma } = require('../src/config/db');

function ask(rl, question) {
  return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));
}

async function run() {
  let fullName = process.env.ADMIN_NAME;
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;

  if (!fullName || !email || !password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    console.log("\n=== Zuby's Collection — Secure Initial Admin Setup ===\n");
    fullName = fullName || (await ask(rl, 'Admin Full Name: '));
    email = email || (await ask(rl, 'Admin Email: '));
    password = password || (await ask(rl, 'Admin Password (min 8 chars): '));
    rl.close();
  }

  email = String(email).trim().toLowerCase();
  if (!fullName || !email.includes('@') || String(password).length < 8) {
    console.error('Error: Valid name, email, and password (min 8 characters) are required.');
    process.exit(1);
  }

  const role = await prisma.role.upsert({
    where: { name: 'SUPER_ADMIN' },
    update: {},
    create: { name: 'SUPER_ADMIN', description: 'Full platform administrator' },
  });

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { fullName, passwordHash, roleId: role.id, isActive: true, emailVerified: true },
    });
    console.log(`Updated administrator account for ${email}.`);
  } else {
    await prisma.user.create({
      data: { fullName, email, passwordHash, roleId: role.id, isActive: true, emailVerified: true },
    });
    console.log(`Created administrator account for ${email}.`);
  }
}

run()
  .catch((err) => {
    console.error('Admin setup failed:', err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
