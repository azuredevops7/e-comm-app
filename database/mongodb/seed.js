// Idempotent demo catalog seed. Run with:
// mongosh "mongodb://<user>:<password>@localhost:27017/admin" database/mongodb/seed.js
const catalog = db.getSiblingDB('ecommerce')
const products = [
  ['Canvas Backpack', 'Accessories', 49.99, 35, 'A lightweight everyday backpack with a padded laptop sleeve.'],
  ['Insulated Water Bottle', 'Accessories', 24.50, 80, 'Double-wall stainless steel bottle for hot or cold drinks.'],
  ['Classic Notebook Set', 'Stationery', 12.99, 120, 'Three ruled notebooks made with recycled paper.'],
  ['Wireless Mouse', 'Electronics', 29.99, 44, 'Quiet wireless mouse with adjustable sensitivity.'],
  ['USB-C Hub', 'Electronics', 39.00, 28, 'Seven-port hub for modern laptops and tablets.'],
  ['Desk Lamp', 'Home', 34.95, 22, 'Dimmable LED desk lamp with a flexible neck.'],
  ['Ceramic Travel Mug', 'Accessories', 21.00, 60, 'Reusable travel mug with a splash-resistant lid.'],
  ['Mechanical Pencil Pack', 'Stationery', 8.49, 100, 'A set of durable mechanical pencils for class and sketching.'],
  ['Laptop Sleeve 13-inch', 'Accessories', 27.50, 31, 'Soft padded sleeve for laptops up to 13 inches.'],
  ['Laptop Sleeve 15-inch', 'Accessories', 31.50, 27, 'Soft padded sleeve for laptops up to 15 inches.'],
  ['Bluetooth Headphones', 'Electronics', 59.99, 19, 'Comfortable over-ear headphones with a built-in microphone.'],
  ['Charging Cable USB-C', 'Electronics', 11.99, 90, 'Braided one-metre USB-C charging cable.'],
  ['Phone Stand', 'Electronics', 14.00, 52, 'Foldable adjustable stand for phones and small tablets.'],
  ['Weekly Planner', 'Stationery', 16.25, 47, 'Undated weekly planner with room for notes and priorities.'],
  ['Sticky Notes Bundle', 'Stationery', 6.99, 150, 'Colorful sticky notes in several useful sizes.'],
  ['Reusable Tote Bag', 'Accessories', 9.50, 110, 'Sturdy cotton tote bag for books and groceries.'],
  ['Wool Blend Beanie', 'Apparel', 22.00, 33, 'Warm rib-knit beanie made for chilly campus mornings.'],
  ['Crewneck Sweatshirt', 'Apparel', 42.00, 25, 'Soft midweight sweatshirt in a relaxed fit.'],
  ['Cotton T-Shirt', 'Apparel', 19.00, 72, 'Everyday cotton tee with a comfortable classic cut.'],
  ['Desk Organizer', 'Home', 18.75, 38, 'Compact organizer for pens, clips, and small desk essentials.'],
  ['USB Desk Fan', 'Electronics', 17.99, 29, 'Quiet USB-powered fan with two speed settings.'],
  ['Portable SSD 500GB', 'Electronics', 74.99, 16, 'Pocket-size solid-state drive for project files and backups.'],
  ['Wireless Keyboard', 'Electronics', 44.00, 23, 'Compact wireless keyboard with a comfortable typing angle.'],
  ['Index Cards', 'Stationery', 4.25, 200, 'Ruled index cards for quick study notes and flashcards.'],
  ['Highlighter Set', 'Stationery', 7.75, 95, 'Five chisel-tip highlighters in bright colors.'],
  ['Minimalist Wallet', 'Accessories', 26.00, 41, 'Slim wallet with slots for cards and folded cash.'],
  ['Lunch Container', 'Home', 15.50, 58, 'Reusable leak-resistant container for packed lunches.'],
  ['Cotton Bath Towel', 'Home', 20.00, 34, 'Soft absorbent cotton towel for dorm or home.'],
  ['Reading Light', 'Home', 13.25, 49, 'Flexible clip-on reading light with adjustable brightness.'],
  ['Sports Water Bottle', 'Accessories', 18.50, 64, 'Lightweight bottle with a flip-top lid for workouts.'],
  ['Canvas Pencil Case', 'Stationery', 10.00, 76, 'Zippered canvas pouch for pens, pencils, and small tools.'],
  ['Phone Charger 20W', 'Electronics', 19.99, 36, 'Compact 20W USB-C wall adapter for compatible devices.'],
  ['Laptop Riser', 'Home', 32.00, 18, 'Adjustable riser that elevates a laptop for a tidier desk.'],
  ['Fleece Zip Hoodie', 'Apparel', 48.00, 21, 'Warm zip-up fleece layer with front pockets.'],
  ['Foldable Umbrella', 'Accessories', 23.00, 40, 'Compact umbrella with a sturdy frame and wrist strap.'],
  ['Study Timer', 'Home', 12.00, 55, 'Simple visual timer for focused study sessions.']
]

catalog.products.createIndex({ name: 1 }, { unique: true })
catalog.products.bulkWrite(products.map(([name, category, price, stock, description]) => ({
  updateOne: {
    filter: { name },
    update: { $set: { name, category, price, stock, description } },
    upsert: true
  }
})))
print(`Seeded ${products.length} catalog products into ecommerce.products`)
