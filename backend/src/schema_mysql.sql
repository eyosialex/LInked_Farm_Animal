-- Animal Farm MySQL Schema
-- Run: mysql -u root -p animal_farm < schema_mysql.sql

CREATE DATABASE IF NOT EXISTS animal_farm;
USE animal_farm;

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100)  NOT NULL,
  email         VARCHAR(100)  NOT NULL UNIQUE,
  phone_number  VARCHAR(20)   NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  role          VARCHAR(20)   NOT NULL DEFAULT 'farmer',
  is_active     TINYINT(1)    NOT NULL DEFAULT 1,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS farmers (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  user_id            INT          NOT NULL UNIQUE,
  location           VARCHAR(150),
  preferred_language VARCHAR(10)  NOT NULL DEFAULT 'en',
  bio                TEXT,
  created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS advisors (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT           NOT NULL UNIQUE,
  specialization   VARCHAR(150),
  experience_years INT           DEFAULT 0,
  location         VARCHAR(150),
  service_area     VARCHAR(255),
  languages        JSON,
  in_person_fee    DECIMAL(10,2) DEFAULT 0.00,
  online_fee       DECIMAL(10,2) DEFAULT 0.00,
  rating           DECIMAL(3,2)  NOT NULL DEFAULT 0.00,
  review_count     INT           NOT NULL DEFAULT 0,
  is_verified      TINYINT(1)    NOT NULL DEFAULT 0,
  availability     JSON,
  bio              TEXT,
  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sellers (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT          NOT NULL UNIQUE,
  business_name VARCHAR(150),
  location      VARCHAR(255),
  description   TEXT,
  rating        DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  review_count  INT          NOT NULL DEFAULT 0,
  is_verified   TINYINT(1)   NOT NULL DEFAULT 0,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS farms (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  farmer_id     INT           NOT NULL,
  name          VARCHAR(150)  NOT NULL,
  farm_type     VARCHAR(100),
  location      VARCHAR(255),
  latitude      DECIMAL(9,6),
  longitude     DECIMAL(9,6),
  size_hectares DECIMAL(10,2),
  notes         TEXT,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS animals (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  farm_id    INT          NOT NULL,
  farmer_id  INT          NOT NULL,
  name       VARCHAR(100),
  tag_id     VARCHAR(50),
  species    VARCHAR(50)  NOT NULL,
  breed      VARCHAR(100),
  sex        VARCHAR(10),
  birth_date DATE,
  weight_kg  DECIMAL(8,2),
  status     VARCHAR(50)  NOT NULL DEFAULT 'active',
  notes      TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (farm_id)   REFERENCES farms(id)   ON DELETE CASCADE,
  FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS animal_health_records (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  animal_id       INT         NOT NULL,
  record_type     VARCHAR(50) NOT NULL,
  description     TEXT        NOT NULL,
  diagnosis       TEXT,
  treatment       TEXT,
  medication      VARCHAR(255),
  dosage          VARCHAR(100),
  administered_by VARCHAR(100),
  record_date     DATE        NOT NULL DEFAULT (CURDATE()),
  next_due_date   DATE,
  notes           TEXT,
  created_by      INT,
  created_at      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS animal_feed_records (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  animal_id   INT          NOT NULL,
  feed_type   VARCHAR(150) NOT NULL,
  quantity_kg DECIMAL(8,2),
  frequency   VARCHAR(100),
  feed_date   DATE         NOT NULL DEFAULT (CURDATE()),
  notes       TEXT,
  created_by  INT,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS animal_breeding_records (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  animal_id       INT         NOT NULL,
  sire_id         INT,
  breeding_date   DATE        NOT NULL,
  method          VARCHAR(50),
  expected_birth  DATE,
  actual_birth    DATE,
  offspring_count INT,
  outcome         VARCHAR(50) DEFAULT 'pending',
  notes           TEXT,
  created_by      INT,
  created_at      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(255) NOT NULL,
  source      VARCHAR(255),
  category    VARCHAR(100),
  animal_type VARCHAR(100),
  language    VARCHAR(10)  NOT NULL DEFAULT 'en',
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_by  INT,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  document_id INT     NOT NULL,
  content     TEXT    NOT NULL,
  chunk_index INT     NOT NULL DEFAULT 0,
  metadata    JSON,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (document_id) REFERENCES knowledge_documents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  farmer_id  INT          NOT NULL,
  title      VARCHAR(255),
  animal_id  INT,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  conversation_id   INT         NOT NULL,
  role              VARCHAR(15) NOT NULL,
  content           TEXT        NOT NULL,
  risk_level        VARCHAR(20),
  sources           JSON,
  recommend_advisor TINYINT(1)  DEFAULT 0,
  image_url         VARCHAR(500),
  created_at        DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS advisor_bookings (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  farmer_id           INT          NOT NULL,
  advisor_id          INT          NOT NULL,
  booking_type         VARCHAR(30)  NOT NULL,
  status               VARCHAR(30)  NOT NULL DEFAULT 'pending',
  animal_id            INT,
  animal_access_status VARCHAR(20)  NOT NULL DEFAULT 'none',
  issue_description    TEXT,
  farm_location       VARCHAR(255),
  latitude            DECIMAL(9,6),
  longitude           DECIMAL(9,6),
  preferred_date      DATE,
  preferred_time      VARCHAR(20),
  confirmed_datetime  DATETIME,
  fee                 DECIMAL(10,2),
  notes               TEXT,
  attachments         JSON,
  created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (farmer_id)  REFERENCES farmers(id)  ON DELETE CASCADE,
  FOREIGN KEY (advisor_id) REFERENCES advisors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS visit_reports (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  booking_id      INT     NOT NULL,
  advisor_id      INT     NOT NULL,
  observations    TEXT    NOT NULL,
  assessment      TEXT,
  recommendations TEXT,
  follow_up_date  DATE,
  attachments     JSON,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES advisor_bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS advisor_reviews (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  booking_id   INT        NOT NULL,
  farmer_id    INT        NOT NULL,
  advisor_id   INT        NOT NULL,
  rating       INT        NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text  TEXT,
  is_moderated TINYINT(1) NOT NULL DEFAULT 0,
  created_at   DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_review (booking_id, farmer_id),
  FOREIGN KEY (booking_id) REFERENCES advisor_bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS booking_messages (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  booking_id    INT         NOT NULL,
  sender_id     INT         NOT NULL,
  sender_role   VARCHAR(20) NOT NULL,
  message       TEXT        NOT NULL,
  animal_status VARCHAR(50),
  created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES advisor_bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  seller_id   INT           NOT NULL,
  name        VARCHAR(255)  NOT NULL,
  description TEXT,
  category    VARCHAR(100)  NOT NULL,
  price       DECIMAL(10,2) NOT NULL,
  quantity    INT           NOT NULL DEFAULT 0,
  unit        VARCHAR(30),
  location    VARCHAR(255),
  images      JSON,
  is_active   TINYINT(1)    NOT NULL DEFAULT 1,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id         INT           NOT NULL,
  seller_id        INT           NOT NULL,
  status           VARCHAR(30)   NOT NULL DEFAULT 'pending',
  total_amount     DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  delivery_address VARCHAR(255),
  notes            TEXT,
  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id)  REFERENCES users(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT           NOT NULL,
  product_id INT           NOT NULL,
  quantity   INT           NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal   DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS farm_jobs (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  posted_by            INT          NOT NULL,
  farm_id              INT,
  title                VARCHAR(255) NOT NULL,
  description          TEXT         NOT NULL,
  location             VARCHAR(255),
  job_type             VARCHAR(50)  NOT NULL DEFAULT 'full_time',
  required_skills      JSON,
  duration             VARCHAR(100),
  compensation         VARCHAR(150),
  schedule             VARCHAR(255),
  status               VARCHAR(30)  NOT NULL DEFAULT 'open',
  application_deadline DATE,
  created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (posted_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS job_applications (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  job_id        INT         NOT NULL,
  applicant_id  INT         NOT NULL,
  cover_message TEXT,
  experience    TEXT,
  skills        JSON,
  availability  VARCHAR(150),
  status        VARCHAR(30) NOT NULL DEFAULT 'pending',
  created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_application (job_id, applicant_id),
  FOREIGN KEY (job_id)       REFERENCES farm_jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (applicant_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS learning_materials (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  title            VARCHAR(255) NOT NULL,
  description      TEXT,
  content_type     VARCHAR(30)  NOT NULL,
  category         VARCHAR(100) NOT NULL,
  content_url      VARCHAR(500),
  content_body     LONGTEXT,
  thumbnail_url    VARCHAR(500),
  duration_minutes INT,
  author_id        INT,
  language         VARCHAR(10)  NOT NULL DEFAULT 'en',
  is_published     TINYINT(1)   NOT NULL DEFAULT 0,
  is_free          TINYINT(1)   NOT NULL DEFAULT 1,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS learning_progress (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT         NOT NULL,
  material_id      INT         NOT NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'started',
  progress_percent INT         NOT NULL DEFAULT 0,
  completed_at     DATETIME,
  created_at       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_progress (user_id, material_id),
  FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES learning_materials(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NOT NULL,
  type       VARCHAR(50)  NOT NULL,
  title      VARCHAR(255) NOT NULL,
  body       TEXT         NOT NULL,
  data       JSON,
  is_read    TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT,
  action      VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id   INT,
  details     JSON,
  ip_address  VARCHAR(50),
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);
