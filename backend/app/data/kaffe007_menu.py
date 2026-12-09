"""Kaffe 007 menu, typed from the 12 paper-menu photos Majid sent on 2 Dec 2026.

Prices are KES and include 16% VAT, like every menu price in the app.
Each row is (category, department, item name, price). Load it with
``python -m app.ops import-menu``; see app/services/menu_import.py.

Sources: the menu booklet (coffee, tea, bobas, food, chicken, pizza, ice creams,
pastries/cakes, shakes, drinks pages), the Breakfast sheet and the BBQ sheet.
Where a printed price was covered by a handwritten sticker, the sticker is used.

Items whose price could not be read, or where two menus disagree, are NOT loaded.
They are listed in PENDING at the bottom with what each menu shows, so they can be
moved into MENU once the restaurant confirms them.
"""

KITCHEN, BARISTA, PASTRY = "Kitchen", "Barista", "Pastry"


def _same(category, department, price, names, suffix=""):
    return [(category, department, f"{n}{suffix}", price) for n in names]


MENU = []

# ---------------------------------------------------------------- Breakfast sheet
# "Served with tea or house coffee" (sheet heading).
MENU += [
    ("Breakfast", KITCHEN, "Eggs & Croissant", 500),
    ("Breakfast", KITCHEN, "Full Breakfast", 850),
    ("Breakfast", KITCHEN, "Royal French Toast (Breakfast)", 600),
    ("Breakfast", KITCHEN, "Classic Waffles", 800),
    ("Breakfast", KITCHEN, "French Toast", 350),
    ("Breakfast", KITCHEN, "Pancakes", 200),
    ("Breakfast", KITCHEN, "Chicken Sandwich", 600),
    ("Breakfast", KITCHEN, "Chicken Lollipops & Chips", 600),
    ("Breakfast", KITCHEN, "Chicken Strips & Pancakes", 1000),
    ("Breakfast", KITCHEN, "Healthy Bowl", 600),
    # Booklet food page, "Breakfast" box (only the rows whose price lines up clearly).
    ("Breakfast", KITCHEN, "Mahamri", 100),
    ("Breakfast", KITCHEN, "Chapati", 100),
    ("Breakfast", KITCHEN, "Kaffe Rolex", 350),
    ("Breakfast", KITCHEN, "Plain Omelette", 150),
    # Prices in this box sit half a row off the names; 8 names and 8 prices, read in order
    # (the same reading the clearer sundae photo later confirmed). Majid said to use these.
    ("Breakfast", KITCHEN, "Spanish Omelette", 200),
    ("Breakfast", KITCHEN, "Samosa (2 pcs)", 200),
    ("Breakfast", KITCHEN, "Sausages (2 pcs)", 100),
    ("Breakfast", KITCHEN, "Kebab", 200),
]

# ---------------------------------------------------------------- BBQ & grill
MENU += [
    ("BBQ & Grill", KITCHEN, "Chicken Tikka (Breast)", 700),
    ("BBQ & Grill", KITCHEN, "Chicken Tikka (Legs)", 700),
    ("BBQ & Grill", KITCHEN, "Chicken Kebab", 750),
    ("BBQ & Grill", KITCHEN, "Chicken Boneless Tikka", 800),
    ("BBQ & Grill", KITCHEN, "Chicken Choora (Whole)", 2400),
    ("BBQ & Grill", KITCHEN, "Chicken Mushkaki", 800),  # BBQ sheet sticker; the food booklet prints 600
    ("BBQ & Grill", KITCHEN, "Fish Tikka", 1000),
    ("BBQ & Grill", KITCHEN, "Fish Pilipili", 1000),
    ("BBQ & Grill", KITCHEN, "Fish Fingers", 1000),
    ("BBQ & Grill", KITCHEN, "Whole Fish", 600),
    ("BBQ & Grill", KITCHEN, "Kingfish", 1000),
    ("BBQ & Grill", KITCHEN, "Lamb Chops", 900),
]

# ---------------------------------------------------------------- Chicken
MENU += [
    ("Chicken", KITCHEN, "KFC Chicken (2 pcs)", 400),
    ("Chicken", KITCHEN, "KFC Chicken (4 pcs)", 800),
    ("Chicken", KITCHEN, "KFC Chicken (6 pcs)", 1200),
    ("Chicken", KITCHEN, "Chicken Wings (6 pcs)", 600),
    ("Chicken", KITCHEN, "Chicken Nuggets (4 pcs)", 350),
    ("Chicken", KITCHEN, "Chicken Nuggets (8 pcs)", 600),
    ("Chicken", KITCHEN, "Chicken Fingers", 1000),
    ("Chicken", KITCHEN, "Shawarma", 500),
    ("Chicken", KITCHEN, "BBQ Chicken Burger", 650),
]

# ---------------------------------------------------------------- Pizza: every flavour in 3 sizes
for flavour in ("Peri Peri", "Hawaii", "Margherita", "Pepperoni", "Chicken Tikka", "BBQ Chicken"):
    for size, price in (("Medium", 800), ("Large", 1100), ("Twin", 1500)):
        MENU.append(("Pizza", KITCHEN, f"{flavour} Pizza - {size}", price))

# ---------------------------------------------------------------- Sides & naan
MENU += [
    ("Sides & Naan", KITCHEN, "Plain Chips", 250),
    ("Sides & Naan", KITCHEN, "Pousin Chips", 350),
    ("Sides & Naan", KITCHEN, "Masala Chips", 350),
    ("Sides & Naan", KITCHEN, "Loaded Fries", 600),
    ("Sides & Naan", KITCHEN, "Potato Wedges", 300),
    ("Sides & Naan", KITCHEN, "Plain Naan", 100),
    ("Sides & Naan", KITCHEN, "Butter & Garlic Naan", 150),
]

# ---------------------------------------------------------------- Salads
MENU += [
    ("Salads", KITCHEN, "Mango Salsa", 1000),
    ("Salads", KITCHEN, "Coleslaw", 500),
    ("Salads", KITCHEN, "Classic Salad", 1000),
    ("Salads", KITCHEN, "Tropical Fruit Salad", 400),
    ("Salads", KITCHEN, "Fruit Salad with Nuts & Honey", 600),
    ("Salads", KITCHEN, "Fruit Salad with Nuts & Yoghurt", 600),
    ("Salads", KITCHEN, "Fruit Salad with Healthy Ice Cream", 600),
    ("Salads", KITCHEN, "Fruit Platter (Nuts, Honey & Ice Cream)", 1000),
]

# ---------------------------------------------------------------- Hot coffee
MENU += [
    ("Coffee", BARISTA, "House Coffee", 200),
    ("Coffee", BARISTA, "Cappuccino", 200),
    ("Coffee", BARISTA, "Cafe Mocha", 400),
    ("Coffee", BARISTA, "Latte", 250),
    ("Coffee", BARISTA, "Flat White", 250),
    ("Coffee", BARISTA, "Macchiato", 400),
    ("Coffee", BARISTA, "Affogato", 350),
    ("Coffee", BARISTA, "Camel Coffee", 250),
    ("Coffee", BARISTA, "Espresso", 200),
    ("Coffee", BARISTA, "Americano", 200),
    ("Coffee", BARISTA, "Long Black", 250),
]
MENU += _same("Coffee", BARISTA, 250,
              ("Mocha Latte", "Spanish Latte", "Caramel Latte", "Vanilla Latte", "Hazelnut Latte", "White Mocha"))

# ---------------------------------------------------------------- Iced coffee (first four prices are handwritten 400)
MENU += _same("Iced Coffee", BARISTA, 400,
              ("Iced Americano", "Iced Latte", "Iced Vanilla Latte", "Iced Caramel Latte",
               "Iced Mocha Latte", "Iced Spanish Latte", "Iced Strawberry Latte"))

# ---------------------------------------------------------------- Tea
MENU += [
    ("Tea", BARISTA, "African Tea", 200),
    ("Tea", BARISTA, "Black Tea", 150),
    ("Tea", BARISTA, "Coffee Tea", 250),
    ("Tea", BARISTA, "Chai Masala", 200),
    ("Tea", BARISTA, "Lemon Tea", 200),
    ("Tea", BARISTA, "Karak Tea", 300),
    ("Tea", BARISTA, "Kahawa Somali", 200),
    ("Tea", BARISTA, "Special Tea", 200),
    ("Tea", BARISTA, "Iced Matcha Tea", 350),
    ("Tea", BARISTA, "Turmeric Tea", 250),
    ("Tea", BARISTA, "Ginger Dawa", 300),
    ("Tea", BARISTA, "Camel Tea", 200),
]

# ---------------------------------------------------------------- Boba tea
MENU += [("Boba Tea", BARISTA, f"{n} Milk Boba", p) for n, p in (
    ("Vanilla", 600), ("Strawberry", 500), ("Matcha", 500), ("Lotus", 600), ("Blueberry", 500),
    ("Chocolate", 500), ("Caramel", 500), ("Oreo", 600), ("Mango", 500), ("Kiwi", 500))]
# "Passion Boba Tea 500" on the Signature Drinks list is the same drink as Passion Bubble Tea 500.
MENU += _same("Boba Tea", BARISTA, 500,
              ("Passion", "Blueberry", "Strawberry", "Coconut", "Hazelnut", "Pineapple"), " Bubble Tea")

# ---------------------------------------------------------------- Mojitos & mocktails
MENU += [
    ("Mojitos & Mocktails", BARISTA, "Kaffe 007 Royale", 700),
    ("Mojitos & Mocktails", BARISTA, "Oasis Breeze", 450),
    ("Mojitos & Mocktails", BARISTA, "Pineapple Smash", 450),
    ("Mojitos & Mocktails", BARISTA, "Watermelon Blaze", 450),
    ("Mojitos & Mocktails", BARISTA, "Blue Lagoon", 350),
    ("Mojitos & Mocktails", BARISTA, "Pina Colada Mocktail", 450),
    ("Mojitos & Mocktails", BARISTA, "Lemonade", 300),
    ("Mojitos & Mocktails", BARISTA, "Sunset Paradise", 500),
    ("Mojitos & Mocktails", BARISTA, "Strawberry Daiquiri", 350),
    ("Mojitos & Mocktails", BARISTA, "Lemonade Mojito", 300),
]
# The mocktail list's "Mojito (flavours available) 400" is covered by these flavours.
MENU += _same("Mojitos & Mocktails", BARISTA, 400,
              ("Virgin", "Blueberry", "Passion", "Strawberry", "Kiwi", "Peach", "Wave", "Watermelon",
               "Hazelnut", "Blue Curacao", "Grenadine"), " Mojito")

# ---------------------------------------------------------------- Juices & slushies
MENU += _same("Juices & Slushies", BARISTA, 200,
              ("Mango", "Watermelon", "Passion", "Pineapple", "Lemon", "Avocado"), " Juice")
MENU += [
    ("Juices & Slushies", BARISTA, "Pawpaw Juice", 250),
    ("Juices & Slushies", BARISTA, "Orange Juice", 250),
    ("Juices & Slushies", BARISTA, "Cocktail Juice", 300),
]
MENU += _same("Juices & Slushies", BARISTA, 500,
              ("Pineapple", "Passion", "Blueberry", "Strawberry", "Watermelon", "Strawberry & Pineapple"), " Slushy")

# ---------------------------------------------------------------- Shakes & smoothies
# Milkshakes, Avocado smoothie and the last two sundaes come from the clearer photos of 8 Dec 2026.
MENU += [("Shakes & Smoothies", BARISTA, f"{n} Milkshake", p) for n, p in (
    ("Vanilla", 400), ("Strawberry", 400), ("Lotus", 450), ("Oreo", 400), ("Blueberry", 400), ("Hazelnut", 400),
    ("Mint", 400), ("Chocolate", 400), ("Mocha", 450), ("Caramel", 400), ("Mint & Chocolate", 450))]
MENU.append(("Shakes & Smoothies", BARISTA, "Espresso Milkshake", 450))
MENU += _same("Shakes & Smoothies", BARISTA, 500,
              ("Banana & Nuts", "Passion", "Mango", "Strawberry", "Blueberry", "Mixed Berries",
               "Tropical", "Pina Colada", "Avocado"), " Smoothie")

# ---------------------------------------------------------------- Ice cream
for flavour in ("Caramel", "Strawberry", "Lotus Biscoff", "Vanilla White", "Mint", "Chocolate", "Corn", "Biscotti"):
    for scoops, price in (("Single", 200), ("Double", 350), ("Triple", 500)):
        MENU.append(("Ice Cream", BARISTA, f"{flavour} Ice Cream - {scoops}", price))
MENU += [
    ("Ice Cream", BARISTA, "Oreo Crunch Ice Roll", 350),
    ("Ice Cream", BARISTA, "Strawberry Bliss Ice Roll", 400),
    ("Ice Cream", BARISTA, "Cookies and Cream Ice Roll", 350),
    ("Ice Cream", BARISTA, "Tropical Sunset Ice Roll", 450),
    ("Ice Cream", BARISTA, "Salted Caramel Crunch Ice Roll", 450),
    ("Ice Cream", BARISTA, "Mango Tango Ice Roll", 450),
]
MENU += _same("Ice Cream", BARISTA, 450, ("Strawberry", "Chocolate", "Oreo", "Caramel", "Mint Chocolate"), " Sundae")
MENU.append(("Ice Cream", BARISTA, "Lotus Biscoff Sundae", 500))

# ---------------------------------------------------------------- Desserts
MENU += [
    ("Desserts", PASTRY, "Chocolate Crepes", 250),
    ("Desserts", PASTRY, "Royal French Toast (Dessert)", 750),
    ("Desserts", PASTRY, "Crepes Fruit Load", 600),
    ("Desserts", PASTRY, "Banana Split", 500),
    ("Desserts", PASTRY, "Oreo Loaded Crepe", 750),
    ("Desserts", PASTRY, "Banana Loaded Crepe", 650),
    ("Desserts", PASTRY, "Lotus Biscoff Loaded Crepe", 750),
]

# ---------------------------------------------------------------- Pastries & snacks
MENU += [
    ("Pastries & Snacks", PASTRY, "Cinnamon Roll", 150),
    ("Pastries & Snacks", PASTRY, "Croissant Plain", 200),
    ("Pastries & Snacks", PASTRY, "Croissant Chocolate", 250),
    ("Pastries & Snacks", PASTRY, "Chocolate Waffle (2 pcs)", 350),
    ("Pastries & Snacks", PASTRY, "Caramel Waffle (2 pcs)", 300),
    ("Pastries & Snacks", PASTRY, "Vanilla Waffle (2 pcs)", 300),
    ("Pastries & Snacks", PASTRY, "Cupcake (2 pcs)", 100),
    ("Pastries & Snacks", PASTRY, "Sandwich Cookies (1 pc)", 200),
    ("Pastries & Snacks", PASTRY, "Cookies (1 pc)", 100),
    ("Pastries & Snacks", PASTRY, "Doughnut (2 pcs)", 100),
]

# ---------------------------------------------------------------- Cakes
_SLICES = ("Vanilla", "Lotus Biscoff", "Lemon", "Chocolate", "Red Velvet", "Rich Passion", "Oreo", "Pina Colada",
           "Coconut", "Caramel Toffee", "Mint", "Mint Chocolate", "Pineapple", "Orange")
MENU += _same("Cakes", PASTRY, 450, _SLICES, " Cake Slice")
_WHOLE_1KG = (("Lotus Biscoff", 3000), ("Rich Passion", 3000), ("Chocolate", 3000), ("Red Velvet", 3000),
              ("Pina Colada", 3000), ("Caramel Toffee", 3000), ("Mint Chocolate", 3000), ("Oreo", 3000),
              ("Lemon", 2500), ("Coconut", 3000), ("Mint", 2500), ("Vanilla", 3000), ("Black Forest", 2500),
              ("Pineapple", 2500))  # Orange 1kg has no printed price: see PENDING
MENU += [("Cakes", PASTRY, f"{n} Cake 1kg", p) for n, p in _WHOLE_1KG]
# "1/2kgs available @ 1,500 all flavours" (birthday cake list, which includes Orange).
MENU += _same("Cakes", PASTRY, 1500, [n for n, _ in _WHOLE_1KG] + ["Orange"], " Cake 1/2kg")

# ---------------------------------------------------------------- Water & sodas
MENU += [
    ("Water & Sodas", BARISTA, "Keringet Water 1 Litre", 150),
    ("Water & Sodas", BARISTA, "Keringet Water 500ml", 100),
    ("Water & Sodas", BARISTA, "Safa Water 1 Litre", 100),
    ("Water & Sodas", BARISTA, "Safa Water 500ml", 50),
]
MENU += _same("Water & Sodas", BARISTA, 100,
              ("Sprite", "Fanta Passion", "Fanta Orange", "Fanta Blackcurrant", "Coca Cola"), " 300ml")

# ---------------------------------------------------------------- Takeaway containers
MENU += [
    ("Containers", BARISTA, "Boba Takeaway Container", 50),
    ("Containers", PASTRY, "Cake Piece Takeaway Box", 50),
    ("Containers", KITCHEN, "Food Takeaway Container", 50),
    ("Containers", BARISTA, "Tea Takeaway Container", 30),
]

# ---------------------------------------------------------------- Extras (coffee page footer)
MENU += [
    ("Extras", BARISTA, "Double Shot (add-on)", 50),
    ("Extras", BARISTA, "Dairy-Free Milk (add-on)", 100),
]


# Not loaded until the restaurant confirms. (name, what the menus show)
PENDING = [
    ("Orange Cake 1kg", "No price printed on the birthday cakes list"),
]
