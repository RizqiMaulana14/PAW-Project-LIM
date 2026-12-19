// Migrasi penambahan index FK/filter dan CHECK constraint secara aman (tanpa menghapus data)
async function addCheckConstraintSafely(queryInterface, table, constraintName, checkExpression) {
  await queryInterface.sequelize.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = '${constraintName}'
      ) THEN
        ALTER TABLE "${table}"
        ADD CONSTRAINT "${constraintName}"
        CHECK (${checkExpression}) NOT VALID;

        ALTER TABLE "${table}"
        VALIDATE CONSTRAINT "${constraintName}";
      END IF;
    END $$;
  `);
}

module.exports = {
  async up(queryInterface) {
    // 1. Index pada Foreign Keys & kolom filter yang sering di-query
    await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS "idx_produk_kategori_id" ON "produk" ("kategori_id");');
    await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS "idx_produk_status" ON "produk" ("status");');
    await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS "idx_peminjaman_produk_id" ON "peminjaman" ("produk_id");');
    await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS "idx_peminjaman_user_id" ON "peminjaman" ("user_id");');
    await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS "idx_peminjaman_status" ON "peminjaman" ("status");');

    // 2. CHECK constraints untuk integritas nilai status dan role di level PostgreSQL
    await addCheckConstraintSafely(
      queryInterface,
      'produk',
      'chk_produk_status',
      `"status" IN ('Tersedia', 'Dipinjam')`
    );
    await addCheckConstraintSafely(
      queryInterface,
      'peminjaman',
      'chk_peminjaman_status',
      `"status" IN ('Sedang dipinjam', 'Jatuh tempo', 'Dikembalikan', 'Dibatalkan')`
    );
    await addCheckConstraintSafely(
      queryInterface,
      'users',
      'chk_users_role',
      `"role" IN ('pustakawan', 'member')`
    );
  },

  async down(queryInterface) {
    // Rollback aman: hapus constraint dan index tanpa menyentuh baris data
    await queryInterface.sequelize.query('ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "chk_users_role";');
    await queryInterface.sequelize.query('ALTER TABLE "peminjaman" DROP CONSTRAINT IF EXISTS "chk_peminjaman_status";');
    await queryInterface.sequelize.query('ALTER TABLE "produk" DROP CONSTRAINT IF EXISTS "chk_produk_status";');

    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "idx_peminjaman_status";');
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "idx_peminjaman_user_id";');
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "idx_peminjaman_produk_id";');
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "idx_produk_status";');
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "idx_produk_kategori_id";');
  }
};
