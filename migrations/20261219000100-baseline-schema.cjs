// Migrasi baseline aman: membuat tabel yang belum ada tanpa menghapus data existing
module.exports = {
  async up(queryInterface, Sequelize) {
    const rawTables = await queryInterface.showAllTables();
    const tables = rawTables.map((t) => (typeof t === 'string' ? t : t.tableName).toLowerCase());

    if (!tables.includes('users')) {
      await queryInterface.createTable('users', {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        kode_anggota: { type: Sequelize.STRING(50), allowNull: false, unique: true },
        nama: { type: Sequelize.STRING(150), allowNull: false },
        email: { type: Sequelize.STRING(150), allowNull: false, unique: true },
        password: { type: Sequelize.STRING(255), allowNull: false },
        role: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'member' },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
      });
    }

    if (!tables.includes('kategori')) {
      await queryInterface.createTable('kategori', {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        nama: { type: Sequelize.STRING(100), allowNull: false, unique: true },
        deskripsi: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
      });
    }

    if (!tables.includes('produk')) {
      await queryInterface.createTable('produk', {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        kode: { type: Sequelize.STRING(50), allowNull: false, unique: true },
        nama: { type: Sequelize.STRING(255), allowNull: false },
        penulis: { type: Sequelize.STRING(255), allowNull: false },
        kategori_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: { model: 'kategori', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT'
        },
        status: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'Tersedia' },
        lokasi_rak: { type: Sequelize.STRING(100), allowNull: true, defaultValue: 'Rak Umum' },
        tahun: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 2024 },
        cover_bg: { type: Sequelize.STRING(255), allowNull: true, defaultValue: 'bg-slate-100' },
        deskripsi: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
      });
    }

    if (!tables.includes('peminjaman')) {
      await queryInterface.createTable('peminjaman', {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        kode: { type: Sequelize.STRING(50), allowNull: false, unique: true },
        produk_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: { model: 'produk', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        user_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: { model: 'users', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL'
        },
        peminjam_nama: { type: Sequelize.STRING(150), allowNull: false, defaultValue: 'Naya Aulia' },
        tanggal_pinjam: { type: Sequelize.STRING(100), allowNull: false },
        tanggal_kembali: { type: Sequelize.STRING(100), allowNull: false },
        sisa_waktu: { type: Sequelize.STRING(100), allowNull: true, defaultValue: '14 hari lagi' },
        status: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'Sedang dipinjam' },
        catatan: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
      });
    } else {
      const peminjamanCols = await queryInterface.describeTable('peminjaman');
      if (!peminjamanCols.user_id) {
        await queryInterface.addColumn('peminjaman', 'user_id', {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: { model: 'users', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL'
        });
      }
    }
  },

  async down() {
    // Baseline dipertahankan agar rollback tidak menghapus tabel dan data produksi yang sudah ada
  }
};
