# App Resources

Place your source images here to generate icons and splash screens for Android and iOS.

## Required Files:
1. `icon-only.png` (1024x1024) - The app icon without background.
2. `icon-foreground.png` (1024x1024) - For Android adaptive icons.
3. `icon-background.png` (1024x1024) - For Android adaptive icons.
4. `splash.png` (2732x2732) - The splash screen image.
5. `splash-dark.png` (2732x2732) - Optional dark mode splash screen.

## How to Generate:
After placing the files, run:
```bash
npm run cap:assets
```
This will automatically generate all the necessary sizes and place them in the correct native project folders.
