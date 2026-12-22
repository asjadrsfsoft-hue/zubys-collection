-- CreateTable
CREATE TABLE "whatsapp_logs" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "to_phone" TEXT NOT NULL,
    "from_number" TEXT,
    "message" TEXT NOT NULL,
    "template_type" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'META_CLOUD',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "error_message" TEXT,
    "provider_message_id" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "related_entity_type" TEXT,
    "related_entity_id" TEXT,
    "sent_at" DATETIME,
    "last_attempt_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "whatsapp_logs_status_idx" ON "whatsapp_logs"("status");

-- CreateIndex
CREATE INDEX "whatsapp_logs_to_phone_idx" ON "whatsapp_logs"("to_phone");

-- CreateIndex
CREATE INDEX "whatsapp_logs_created_at_idx" ON "whatsapp_logs"("created_at");
