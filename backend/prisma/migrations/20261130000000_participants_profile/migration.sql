-- Participants : fonction, structure et lieu de provenance ; paiement (Wave / Orange Money) et
-- montant ne sont plus saisis (colonnes conservées pour les données existantes) ; téléphone facultatif
ALTER TABLE "participants" ADD COLUMN IF NOT EXISTS "jobTitle" TEXT;
ALTER TABLE "participants" ADD COLUMN IF NOT EXISTS "structure" TEXT;
ALTER TABLE "participants" ADD COLUMN IF NOT EXISTS "origin" TEXT;
ALTER TABLE "participants" ALTER COLUMN "phone" DROP NOT NULL;
ALTER TABLE "participants" ALTER COLUMN "paymentMode" DROP NOT NULL;
ALTER TABLE "participants" ALTER COLUMN "amount" DROP NOT NULL;
