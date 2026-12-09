-- REVIEW ONLY. Do not apply without a separate migration approval.
-- Intended for the application's existing MySQL/InnoDB order database.
CREATE TABLE payment_finalizations (
  checkout_reference varchar(60) NOT NULL PRIMARY KEY,
  tx_ref varchar(300) NOT NULL UNIQUE,
  provider_transaction_id varchar(120) NOT NULL UNIQUE,
  order_number varchar(64) NOT NULL UNIQUE,
  customer_email varchar(320) NOT NULL,
  amount decimal(10,2) NOT NULL,
  currency char(3) NOT NULL,
  status enum('paid','review_required') NOT NULL DEFAULT 'paid',
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT payment_finalizations_amount_positive CHECK (amount > 0)
) ENGINE=InnoDB;

CREATE TABLE payment_fulfillment_outbox (
  checkout_reference varchar(60) NOT NULL PRIMARY KEY,
  order_number varchar(64) NOT NULL UNIQUE,
  status enum('pending','claimed','delivered','blocked') NOT NULL DEFAULT 'pending',
  attempt_count int unsigned NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT payment_fulfillment_checkout_fk FOREIGN KEY (checkout_reference)
    REFERENCES payment_finalizations(checkout_reference)
) ENGINE=InnoDB;

CREATE TABLE payment_reversal_reviews (
  provider_event_id varchar(180) NOT NULL PRIMARY KEY,
  provider_transaction_id varchar(120) NOT NULL,
  tx_ref varchar(300),
  status enum('review_required','reviewed') NOT NULL DEFAULT 'review_required',
  reason varchar(300) NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX payment_reversal_transaction_idx (provider_transaction_id)
) ENGINE=InnoDB;
