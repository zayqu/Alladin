# AlladinB2B: store texts for version 1.1.0

Draft of 27 December 2026. Nothing is sent to a store before the owner says yes. Say only what the shop really does.

## App Store

The owner, 27 December: the shop is general. Chairs are only the start; it will sell everything from China to the whole world, and bank transfer is temporary. So no single product and no payment method in these texts.

**Name** (30): AlladinB2B

**Subtitle** (30): Buy from China, worldwide

**Promotional text** (170): Products from China for your business, wherever you are. Search with a photo, order in bulk, choose who ships and follow every step in the app.

**Keywords** (100): wholesale,bulk,import,supplier,sourcing,business,shop,shipping,trade,products,order,global,jumla

**Description** (4000):

AlladinB2B brings products from China to businesses around the world. Find what you need, order in bulk and follow your order from start to finish, all in one app.

FIND IT FAST
- Search in your own language
- Take a photo of a product and find similar ones. The photo stays on your phone
- Can't find it? Send us a photo and we will look for it

ORDER FOR YOUR BUSINESS
- See the price for each piece and the smallest number you can order
- Mix colours on selected products
- See prices in your currency

CHOOSE HOW IT SHIPS
- We ship it to you, or we bring it to your own agent in China
- You get the shipping price before you pay for shipping

ALWAYS KNOW WHERE YOU STAND
- Every step of your order is on one page
- Pay with the options shown at checkout
- Write to us in the app about a product or an order, with photos

We got you all, you all got us.

**What's new** (4000):
- A new design, in light and dark
- Find a product with a photo
- Write to us in the app about a product or an order
- Send your payment receipt inside your order
- Mix colours in one order on selected products
- See the delivery time before you order

## Google Play

**App name** (30): AlladinB2B: Buy from China

**Short description** (80): Products from China for your business. Order in bulk, shipped worldwide.

**Full description** (4000): the same as the App Store description.

**What's new** (500): New design in light and dark. Find a product with a photo. Write to us in the app. Send your payment receipt inside your order. Mix colours on selected products. See the delivery time before you order.

## Answers both stores ask for

The live App Store page names only email, name and phone number. With this version it must also name:

- Address (delivery), purchase history (orders)
- Photos: only those a customer sends in a message or as a receipt. Photos used for search stay on the phone
- Messages a customer writes to the shop
- All of it is linked to the account and used to run the shop. Nothing is used for tracking or advertising
- Account and data can be deleted in the app: Account > Profile
- Both reviewers need a customer account to sign in with. The owner makes it and types it into the store page himself; never write it here

## Order of work

1. The owner tests messages and receipts with photos in the test app on his phone
2. New pictures of the app (the ones in this folder show the old design)
3. Version 1.1.0 in `app.json`. From then on the old test app gets no more updates, so make a new one
4. Google: solved. Play Console (account "Daraja", mazikuholdings) has our new upload key, the same one as in Expo; Google accepts it from 27 December 2026, 11:44 PM. The app live in Play is from 23 July 2026. One change waits unsent there, the trader status declaration: ask the owner before sending it
   Apple: the owner cannot sign in (code by SMS blocked, no iPhone). Baraka may be able to upload; Expo has no Apple keys yet
5. Show the owner everything, then send it in

Picture sizes: iPhone 1242 x 2688, iPad 2752 x 2064, Google phone 1080 x 1920 or taller.

## Added with notifications (27 December 2026)

Both stores: the app keeps a device number for notifications (Google: "Device or other IDs", Apple: "Device ID"), linked to the account, only for app functionality, not for ads. It is deleted at sign-out and with the account.
