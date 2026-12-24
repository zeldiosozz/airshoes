# Bovant homepage

The homepage is served at `/` by `src/app/(store)/page.tsx` and `src/components/sites/bovant/home-content.tsx`. The shared storefront layout owns the header, search, cart drawer and footer. See [Standalone Bovant storefront](storefront.md) for the complete route map and local behavior.

## Rendered comparisons

Desktop was reviewed at 1280 × 720 with a 1265px content viewport. The source and local both use a 1200px maximum page width, 50px inner gutters, four 269px columns and 8px gaps. The hero begins at approximately y=151 in the source and y=152 locally. Product and collection images, titles and prices were compared after scrolling.

Mobile was reviewed at 390 × 844 with a 375px content viewport. Both use a 375px square hero, 15px section gutters and two 170.5px product columns. The source header ends at approximately y=118. The menu, search overlay and empty cart were inspected and exercised locally. Minor spacing and motion differences remain in overlays and reveals.
