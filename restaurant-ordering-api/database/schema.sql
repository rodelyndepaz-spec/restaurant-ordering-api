CREATE DATABASE IF NOT EXISTS restaurant_db CHARACTER SET utf8mb4;
USE restaurant_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `staff_user`;
CREATE TABLE `staff_user` (
  `user_id` int(11) NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('Admin','Manager','Waiter','Kitchen','Cashier','Inventory') NOT NULL DEFAULT 'Waiter',
  `email` varchar(100) DEFAULT NULL,
  `is_active` tinyint(4) NOT NULL DEFAULT 1,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `updated_at` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `IDX_5b021acaebf628d940d8ad2476` (`username`),
  UNIQUE KEY `IDX_41a4f42a05b7aee26f9d3a0bb6` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

DROP TABLE IF EXISTS `category`;
CREATE TABLE `category` (
  `category_id` int(11) NOT NULL AUTO_INCREMENT,
  `category_name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `IDX_9359e3b1d5e90d7a0fbe3b2807` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

DROP TABLE IF EXISTS `menu_item`;
CREATE TABLE `menu_item` (
  `menu_item_id` int(11) NOT NULL AUTO_INCREMENT,
  `category_id` int(11) NOT NULL,
  `item_name` varchar(100) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `is_available` tinyint(4) NOT NULL DEFAULT 1,
  PRIMARY KEY (`menu_item_id`),
  UNIQUE KEY `IDX_3abc61796b7344f1e098c372a0` (`item_name`),
  KEY `FK_0d7401f822dda4303ecdeea2ca1` (`category_id`),
  CONSTRAINT `FK_0d7401f822dda4303ecdeea2ca1` FOREIGN KEY (`category_id`) REFERENCES `category` (`category_id`) ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

DROP TABLE IF EXISTS `ingredient`;
CREATE TABLE `ingredient` (
  `ingredient_id` int(11) NOT NULL AUTO_INCREMENT,
  `ingredient_name` varchar(100) NOT NULL,
  `unit` varchar(20) NOT NULL,
  `stock_quantity` decimal(10,2) NOT NULL DEFAULT 0.00,
  `reorder_level` decimal(10,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`ingredient_id`),
  UNIQUE KEY `IDX_6d2441f590071d0171d51ba699` (`ingredient_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

DROP TABLE IF EXISTS `menu_item_ingredient`;
CREATE TABLE `menu_item_ingredient` (
  `menu_item_ingredient_id` int(11) NOT NULL AUTO_INCREMENT,
  `menu_item_id` int(11) NOT NULL,
  `ingredient_id` int(11) NOT NULL,
  `quantity_used` decimal(10,2) NOT NULL,
  PRIMARY KEY (`menu_item_ingredient_id`),
  UNIQUE KEY `uq_menu_item_ingredient` (`menu_item_id`,`ingredient_id`),
  KEY `FK_f409e7bf0a1e617ff9baa0e21d7` (`ingredient_id`),
  CONSTRAINT `FK_781aaab1ed79122dfa11fd3e9d7` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_item` (`menu_item_id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT `FK_f409e7bf0a1e617ff9baa0e21d7` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredient` (`ingredient_id`) ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

DROP TABLE IF EXISTS `customer_order`;
CREATE TABLE `customer_order` (
  `order_id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `table_number` int(11) DEFAULT NULL,
  `order_type` enum('Dine-In','Take-Out') NOT NULL,
  `order_status` enum('Pending','Preparing','Served','Paid') NOT NULL DEFAULT 'Pending',
  `order_date` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `total_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`order_id`),
  KEY `FK_3ac7322dfcd8299d0b06dbdb554` (`user_id`),
  CONSTRAINT `FK_3ac7322dfcd8299d0b06dbdb554` FOREIGN KEY (`user_id`) REFERENCES `staff_user` (`user_id`) ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

DROP TABLE IF EXISTS `order_item`;
CREATE TABLE `order_item` (
  `order_item_id` int(11) NOT NULL AUTO_INCREMENT,
  `order_id` int(11) NOT NULL,
  `menu_item_id` int(11) NOT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `sub_total` decimal(10,2) NOT NULL,
  PRIMARY KEY (`order_item_id`),
  KEY `FK_e9674a6053adbaa1057848cddfa` (`order_id`),
  KEY `FK_2dcc6c8c2d412597a9c8be73235` (`menu_item_id`),
  CONSTRAINT `FK_2dcc6c8c2d412597a9c8be73235` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_item` (`menu_item_id`) ON UPDATE NO ACTION,
  CONSTRAINT `FK_e9674a6053adbaa1057848cddfa` FOREIGN KEY (`order_id`) REFERENCES `customer_order` (`order_id`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

DROP TABLE IF EXISTS `payment`;
CREATE TABLE `payment` (
  `payment_id` int(11) NOT NULL AUTO_INCREMENT,
  `order_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `payment_method` enum('Cash','Card','GCash') NOT NULL,
  `amount_paid` decimal(10,2) NOT NULL,
  `payment_date` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `reference_no` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `IDX_f5221735ace059250daac9d980` (`order_id`),
  UNIQUE KEY `REL_f5221735ace059250daac9d980` (`order_id`),
  KEY `FK_c66c60a17b56ec882fcd8ec770b` (`user_id`),
  CONSTRAINT `FK_c66c60a17b56ec882fcd8ec770b` FOREIGN KEY (`user_id`) REFERENCES `staff_user` (`user_id`) ON UPDATE NO ACTION,
  CONSTRAINT `FK_f5221735ace059250daac9d9803` FOREIGN KEY (`order_id`) REFERENCES `customer_order` (`order_id`) ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
;

SET FOREIGN_KEY_CHECKS = 1;
