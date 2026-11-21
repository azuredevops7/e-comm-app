INSERT IGNORE INTO categories (id, name, description) VALUES
    (1, 'Desk essentials', 'Useful items for a productive study space'),
    (2, 'Bags', 'Bags for class and everyday use'),
    (3, 'Accessories', 'Small items to make student life easier');

INSERT IGNORE INTO products
    (id, category_id, name, description, price, stock_quantity, image_url, created_at)
VALUES
    (1, 1, 'Study notebook', 'A sturdy lined notebook for class notes and ideas.', 6.50, 40, NULL, CURRENT_TIMESTAMP),
    (2, 1, 'Desk lamp', 'A compact lamp for late-night reading and study sessions.', 24.00, 15, NULL, CURRENT_TIMESTAMP),
    (3, 2, 'Canvas backpack', 'A roomy everyday backpack with a padded laptop pocket.', 39.95, 12, NULL, CURRENT_TIMESTAMP),
    (4, 3, 'Reusable water bottle', 'A lightweight bottle to keep on your desk or take to class.', 14.25, 30, NULL, CURRENT_TIMESTAMP),
    (5, 3, 'Wireless mouse', 'A simple wireless mouse for a laptop or desktop setup.', 19.99, 18, NULL, CURRENT_TIMESTAMP),
    (6, 1, 'Pen set', 'A set of smooth-writing pens for notes and assignments.', 8.75, 50, NULL, CURRENT_TIMESTAMP);
