'use strict';

// Tiện ích mua bán phân hệ B: báo giảm giá tin đã lưu, trả giá, theo dõi người bán, tìm kiếm đã lưu,
// hỏi đáp công khai, tin đã xem, thông báo chung và yêu cầu hỗ trợ.
module.exports = {
  async up(queryInterface, Sequelize) {
    const { INTEGER, STRING, DECIMAL, DATE, BOOLEAN, TEXT } = Sequelize;
    const existing = new Set((await queryInterface.showAllTables()).map((name) => String(name.tableName || name).toLowerCase()));
    const now = { type: DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') };
    const id = { type: INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false };
    const ref = (model, key, extra = {}) => ({
      type: INTEGER.UNSIGNED, allowNull: false, references: { model, key }, onUpdate: 'CASCADE', onDelete: 'CASCADE', ...extra,
    });
    // Chạy lại được khi lần trước dừng giữa chừng (MySQL không hoàn tác lệnh tạo bảng).
    const create = async (name, columns, indexes = []) => {
      if (!existing.has(name.toLowerCase())) await queryInterface.createTable(name, columns);
      const current = new Set((await queryInterface.showIndex(name)).map((index) => index.name));
      for (const [indexName, fields] of indexes) {
        if (!current.has(indexName)) await queryInterface.addIndex(name, fields, { name: indexName });
      }
    };

    const favorites = await queryInterface.describeTable('Favorites');
    if (!favorites.LastPrice) {
      await queryInterface.addColumn('Favorites', 'LastPrice', { type: DECIMAL(18, 2), allowNull: true });
    }
    // Mốc giá ban đầu là giá hiện tại nên không báo giảm giá cho thay đổi cũ.
    await queryInterface.sequelize.query(
      'UPDATE Favorites f JOIN Listings l ON l.ListingId = f.ListingId SET f.LastPrice = l.Price WHERE f.LastPrice IS NULL'
    );

    await create('ListingOffers', {
      OfferId: id,
      ListingId: ref('Listings', 'ListingId'),
      BuyerId: ref('Users', 'UserId'),
      SellerId: ref('Users', 'UserId'),
      Amount: { type: DECIMAL(18, 2), allowNull: false },
      CounterAmount: { type: DECIMAL(18, 2), allowNull: true },
      AgreedAmount: { type: DECIMAL(18, 2), allowNull: true },
      OriginalPrice: { type: DECIMAL(18, 2), allowNull: false },
      Message: { type: STRING(300), allowNull: true },
      Status: { type: STRING(20), allowNull: false, defaultValue: 'PENDING' },
      ExpiresAt: { type: DATE, allowNull: false },
      CreatedAt: now,
      UpdatedAt: { type: DATE, allowNull: true },
    }, [
      ['listing_offers_listing_status', ['ListingId', 'Status']],
      ['listing_offers_buyer', ['BuyerId', 'CreatedAt']],
      ['listing_offers_seller', ['SellerId', 'Status', 'CreatedAt']],
      ['listing_offers_status_expires', ['Status', 'ExpiresAt']],
    ]);

    await create('SellerFollows', {
      FollowerId: ref('Users', 'UserId', { primaryKey: true }),
      SellerId: ref('Users', 'UserId', { primaryKey: true }),
      CreatedAt: now,
    });

    await create('SavedSearches', {
      SavedSearchId: id,
      UserId: ref('Users', 'UserId'),
      Name: { type: STRING(100), allowNull: false },
      Keyword: { type: STRING(100), allowNull: true },
      CategoryId: ref('Categories', 'CategoryId', { allowNull: true }),
      MinPrice: { type: DECIMAL(18, 2), allowNull: true },
      MaxPrice: { type: DECIMAL(18, 2), allowNull: true },
      Location: { type: STRING(100), allowNull: true },
      CreatedAt: now,
    });

    await create('ListingQuestions', {
      QuestionId: id,
      ListingId: ref('Listings', 'ListingId'),
      AskerId: ref('Users', 'UserId'),
      Question: { type: STRING(500), allowNull: false },
      Answer: { type: STRING(1000), allowNull: true },
      AnsweredAt: { type: DATE, allowNull: true },
      Status: { type: STRING(20), allowNull: false, defaultValue: 'VISIBLE' },
      CreatedAt: now,
    }, [['listing_questions_listing', ['ListingId', 'Status', 'CreatedAt']]]);

    await create('ListingViews', {
      UserId: ref('Users', 'UserId', { primaryKey: true }),
      ListingId: ref('Listings', 'ListingId', { primaryKey: true }),
      ViewedAt: now,
    }, [['listing_views_user_time', ['UserId', 'ViewedAt']]]);

    // Tin đã được báo cho người theo dõi / tìm kiếm đã lưu. Tin có sẵn coi như đã báo.
    await create('ListingAlerts', {
      ListingId: ref('Listings', 'ListingId', { primaryKey: true }),
      CreatedAt: now,
    });
    await queryInterface.sequelize.query(
      `INSERT IGNORE INTO ListingAlerts (ListingId) SELECT ListingId FROM Listings WHERE Status IN ('ACTIVE','RESERVED','SOLD','HIDDEN','SUSPENDED','REMOVED')`
    );

    await create('Announcements', {
      AnnouncementId: id,
      Title: { type: STRING(120), allowNull: false },
      Message: { type: STRING(500), allowNull: false },
      LinkUrl: { type: STRING(255), allowNull: true },
      Tone: { type: STRING(20), allowNull: false, defaultValue: 'INFO' },
      StartsAt: { type: DATE, allowNull: true },
      EndsAt: { type: DATE, allowNull: true },
      IsActive: { type: BOOLEAN, allowNull: false, defaultValue: true },
      CreatedBy: ref('Users', 'UserId', { onDelete: 'RESTRICT' }),
      CreatedAt: now,
      UpdatedAt: { type: DATE, allowNull: true },
    });

    await create('SupportTickets', {
      TicketId: id,
      UserId: ref('Users', 'UserId'),
      Topic: { type: STRING(30), allowNull: false },
      Subject: { type: STRING(150), allowNull: false },
      Status: { type: STRING(20), allowNull: false, defaultValue: 'OPEN' },
      CreatedAt: now,
      UpdatedAt: now,
    }, [
      ['support_tickets_status', ['Status', 'UpdatedAt']],
    ]);

    await create('SupportMessages', {
      MessageId: id,
      TicketId: ref('SupportTickets', 'TicketId'),
      SenderId: ref('Users', 'UserId'),
      IsStaff: { type: BOOLEAN, allowNull: false, defaultValue: false },
      Content: { type: TEXT, allowNull: false },
      CreatedAt: now,
    });
  },

  async down(queryInterface) {
    for (const table of ['SupportMessages', 'SupportTickets', 'Announcements', 'ListingAlerts', 'ListingViews', 'ListingQuestions', 'SavedSearches', 'SellerFollows', 'ListingOffers']) {
      await queryInterface.dropTable(table);
    }
    await queryInterface.removeColumn('Favorites', 'LastPrice');
  },
};
