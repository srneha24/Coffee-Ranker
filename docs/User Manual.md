# Coffee Ranker — User Manual

Welcome to **Coffee Ranker** (v1.0.1), a mobile app for tracking, rating, and ranking the coffees and cafes you try.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Navigation Overview](#navigation-overview)
3. [Homepage Highlights](#homepage-highlights)
4. [Exploring & Managing Coffees](#exploring--managing-coffees)
5. [Exploring & Managing Cafes](#exploring--managing-cafes)
6. [Cafe Coffee Details & Ratings](#cafe-coffee-details--ratings)
7. [Profile, Preferences & Personal Lists](#profile-preferences--personal-lists)
8. [Ranking Your Coffees](#ranking-your-coffees)
9. [Theme Settings & Sign Out](#theme-settings--sign-out)
10. [Tips & Troubleshooting](#tips--troubleshooting)

---

## Getting Started

> **Important:** Your account must be created by an admin before you can use the app. There is no self-service sign-up in the mobile app.

### Signing In

1. Open the **Coffee Ranker** app.
2. Enter the **Username** and **Password** provided by your admin.
   - Passwords must be **8 to 32 characters** long.
3. Tap **Sign In**.

> **Note:** If the backend server is waking up from idle, you may briefly see the message *"Heating up the espresso machine..."* while signing in. Please wait a moment for the connection to complete.

### First-Time Password Update

On your first sign-in (before you have updated your temporary password), the app automatically opens the **Update Your Password** screen.

1. Enter your **Current Password**.
2. Enter a **New Password** (8 to 32 characters).
3. Re-enter it in **Confirm New Password**.
4. Tap **Update Password** to enter the app.

---

## Navigation Overview

### Bottom Navigation Bar

The bottom bar stays visible across the main sections of the app:

| Tab | What it opens |
| :--- | :--- |
| **Homepage** | Your coffee highlights dashboard |
| **Coffee** | The full catalog of coffee types |
| **Cafe** | The list of cafes and their menus |

### Header Profile Button

Tap the **person icon** in the top-right corner of the header from any main screen to open your **Profile**.

### Refreshing Data

Pull down on any list or detail screen to refresh data from the server.

---

## Homepage Highlights

The **Homepage** displays **Your Coffee Highlights** in two cards:

- **Highest Ranked Coffee**: Shows your `#1` ranked coffee with its photo, name, description, rank badge, and average rating badge.
  - Tap the card to open its **Coffee Details** screen.
  - If you have not ranked any coffees yet, tap **Explore Coffees** to get started.
- **Highest Rated Cafe Coffee**: Shows your highest-rated cafe menu item with the coffee name, cafe name, average rating, and total rating count.
  - Tap the card to open its **Cafe Coffee Details** screen.
  - If you have not rated any cafe coffees yet, tap **Explore Cafes** to get started.

---

## Exploring & Managing Coffees

Open the **Coffee** tab to browse the shared catalog of coffee types in a 2-column grid.

### Searching & Reading Coffee Cards

- Use the **Search coffees...** bar to filter by name.
- Each card shows:
  - Coffee photo (or a placeholder icon)
  - **Bookmark icon**: Tap directly on the card to save or unsave the coffee.
  - **Milk indicator**: `🥛` for milk-based coffees, `◓🥛` for partially milk-based coffees. (Hidden when not milk-based.)
  - **Rank badge** (`#N`): Shown if you have ranked this coffee.
  - **Average rating badge**: Shown if you have rated this coffee at one or more cafes.

### Creating a New Coffee

1. On the **Coffee** tab, tap the floating **+** button in the bottom-right corner.
2. Fill in the form:
   - **Coffee Name** *(required)* — e.g., `Flat White`.
   - **Description** *(required)* — flavour, preparation, or origin notes.
   - **Milk-Based** — select **Yes**, **No**, or **Partially**.
   - **Photo** *(optional)* — tap **Choose JPEG or PNG image** to select and crop a photo from your library. You can tap **Remove Photo** to clear it.
3. Tap **Create Coffee**.

### Viewing Coffee Details

Tap any coffee card to open **Coffee Details**, which displays the full photo, name, rank badge, average rating badge, milk indicator, and description.

From the bottom action bar:

- **Trophy icon** *(shown when unranked)*: Opens the ranking dialog to add this coffee to your ranked list. If the coffee is already ranked, tap the **`#N` rank badge** near the title to update or remove its rank.
- **Bookmark icon**: Saves or unsaves the coffee.

---

## Exploring & Managing Cafes

Open the **Cafe** tab to browse cafes.

### Searching & Reading Cafe Cards

- Use the **Search cafes...** bar to filter cafes.
- Each card displays:
  - Cafe name
  - Up to two listed branches (with a `+N` pill if there are more)
  - An **ON THE MENU** preview showing the total drink count and up to three featured menu items

### Creating a New Cafe

1. On the **Cafe** tab, tap the floating **+** button in the bottom-right corner.
2. Enter:
   - **Cafe Name** *(required)* — e.g., `North End`.
   - **Initial Branch** *(required)* — e.g., `Gulshan-2`.
3. Tap **Create Cafe**.

### Cafe Details & Menu

Tap a cafe card to view its **Cafe Details** screen:

- **Branches**: All branches listed for this cafe appear as chips at the top.
- **Search coffee in this cafe...**: Filters the cafe's menu.
- **Menu Grid**: Displays each coffee served at this cafe with:
  - Menu item name
  - Prices by size (or *Price not set*)
  - Average rating badge and rating count
  - **Bookmark icon** to save or unsave the menu item

### Adding a Branch or Menu Item

On **Cafe Details**, tap the floating **+** button in the bottom-right corner to reveal two options:

1. **Add Branch**:
   - Opens a modal asking for **Branch Name** (e.g., `Banani`).
   - Tap **Add Branch** to save.
2. **Add Coffee**:
   - Opens **Add Coffee to Cafe**.
   - **Select Coffee**: Choose a coffee type from the dropdown list.
   - **Custom Menu Name** *(optional)*: Leave blank to use the default coffee name.
   - **Cafe-Specific Description** *(optional)*: Notes unique to this cafe (e.g., *Served with house oat milk*).
   - **Prices** *(optional)*: Enter a **Size** (e.g., `Regular`) and a positive **Price**. Tap **+ Add Size** to add more sizes, or the trash icon to remove a row.
   - Tap **Add Coffee to Cafe**.

---

## Cafe Coffee Details & Ratings

Tap any item on a cafe's menu to open **Cafe Coffee Details**.

### Viewing & Editing Menu Item Info

This screen shows:

- Menu item name and an **edit (pencil) icon** in the top-right to open **Update [Name]** (edit name, description, and size/price rows).
- Cafe name (tappable link back to **Cafe Details**).
- Average rating and total rating count.
- **Type** link (tappable link to the base **Coffee Details** screen).
- Description and listed prices by size.
- Floating **bookmark button** in the bottom-right corner to save or unsave this menu item.

### Adding a Rating

1. Under **Ratings**, tap **New Rating**.
2. Fill in the **Rate Cafe Coffee** form:
   - **Branch** *(required)*: Select which branch you visited.
   - **Rating (0.0 – 5.0)** *(required)*: Enter a decimal rating between `0.0` and `5.0` (rounded to one decimal place).
   - **Visit Date** *(required)*: Defaults to today. Use the date picker on mobile (or date input on web).
   - **Coffee Additions** *(optional)*: Tap presets (`Extra Shot`, `Oat Milk`, `Almond Milk`, `Soy Milk`, `White Sugar`, `Brown Sugar`) or add custom items using **Add another (Optional)**.
   - **Flavour / Vibe** *(optional)*: Tap presets (`Nutty`, `Sweet`, `Bitter`, `Warm`, `Cozy`, `Specialty`, `Custom Order`, `Regular`) or add custom tags using **Add another (Optional)**.
   - **Notes** *(optional)*: Write tasting or visit notes.
   - **Photo** *(optional)*: Tap **Choose Photo** to attach an image from your library.
3. Tap **Submit Rating**.

### Updating a Rating (Including Sleep Quality)

1. On an existing rating card, tap the **edit (pencil) icon**.
2. Modify any fields as needed.
3. When editing an existing rating, an additional **Sleep Quality** slider appears:
   - Drag the slider to record sleep quality from **`1 / 10`** to **`10 / 10`**.
   - Tap **Clear sleep quality** to remove the value.
4. Tap **Save Changes**.

### Deleting a Rating

1. On a rating card, tap the **trash icon**.
2. Confirm in the **Delete rating?** dialog by tapping **Delete**.

> Deleted ratings cannot be recovered.

---

## Profile, Preferences & Personal Lists

Tap the **person icon** in the top-right header to open your **Profile**.

### Updating Your Info & Preferences

On your profile card, tap the **edit (pencil) icon** next to your name to open **Update User Info**:

- **Name**: Your display name.
- **Coffee Preferences**: Tap the dropdown to select one or more coffees from the catalog.
- **Flavour Note Preferences**: Tap preset chips (`Nutty`, `Acidic`, `Chocolate`, `Bitter`, `Sweet`, `Floral`, `Citrus`, `Caramel`, `Earthy`, `Spicy`, `Light Roast`, `Medium Roast`, `Dark Roast`) or add custom notes under **Add another flavour note**.

Tap **Save Changes** when done.

### Changing Your Password

On your profile card, tap **Update Password**, enter your current password, choose a new password (8–32 characters), confirm it, and tap **Update Password**.

### Personal Lists

Below your profile card, four shortcuts open your saved and tracked collections:

| List | Description |
| :--- | :--- |
| **Rated Cafe Coffees** | Searchable list of every cafe coffee you have rated, showing average rating and rating count. |
| **Ranked Coffees** | Interactive shelf view of your personal coffee ranking (see [Ranking Your Coffees](#ranking-your-coffees)). |
| **Saved Cafe Coffees** | Searchable list of bookmarked cafe menu items, grouped by cafe. |
| **Saved Coffees** | Searchable 2-column grid of bookmarked coffee types. Unbookmarking an item removes it from the grid immediately. |

---

## Ranking Your Coffees

There are two ways to rank coffees:

### 1. From Coffee Details

1. Open any coffee's detail screen.
2. Tap the **trophy icon** (if unranked) or the **`#N` rank badge** (if already ranked).
3. Enter a **Rank Position** (`1` = highest).
4. Tap **Save**.

To unrank a coffee, open the rank modal, tap **Remove From Ranking**, and confirm.

### 2. From the Ranked Coffees Shelf

Open **Profile → Ranked Coffees** to view your coffees arranged on numbered shelves (`#1` at the top).

- **Reorder by dragging**: Drag any coffee card between shelves to move it to a new rank. The app automatically saves and refreshes the updated rankings.
- **Auto-rank from your ratings**: Tap the **auto-rank button** (`𖤹`) in the top-right corner to automatically calculate rankings based on your ratings.
- **Open details**: Tap a card to open its **Coffee Details** screen.

While auto-ranking or reordering is in progress, an overlay displays (*"Auto-ranking your coffees..."* or *"Adjusting rankings..."*) until the update finishes.

---

## Theme Settings & Sign Out

At the bottom of the **Profile** screen:

- **Theme**: Choose between **System** (follows your device setting), **Light**, and **Dark**.
- **Sign Out**: Clears your saved session and returns you to the **Sign In** screen.

---

## Tips & Troubleshooting

- **Password error on sign-in or update**: Passwords must be between **8 and 32 characters**. Make sure the confirmation field matches when updating your password.
- **Slow initial sign-in**: The *"Heating up the espresso machine..."* message means the server is waking up. Wait a few seconds and try again only if an error appears.
- **Empty lists after making changes**: Pull down to refresh the screen.
- **Signed out unexpectedly**: If your session expires, the app returns you to the **Sign In** screen; sign back in to continue.
- **Missing a coffee when adding to a cafe menu**: Create the coffee first from the **Coffee** tab, then return to the cafe and choose it in **Add Coffee to Cafe**.
- **No self-registration**: New user accounts are created by an administrator. Contact your admin if you need an account or forget your password.
