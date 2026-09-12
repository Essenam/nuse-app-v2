# Mobile fit polish for the Nuse app

## Goal
Make the signed-in women’s app feel intentional and comfortable on small Android phones without redesigning it or changing any features.

## Changes
- Review the core phone journey: onboarding, Home, daily entry, History, Learn, Loans, and You.
- Standardize page side spacing, top spacing, and safe clearance above the fixed bottom navigation.
- Fix dense layouts that become cramped on narrow phones, especially three-column summaries, form rows, long French labels, amounts, and action rows.
- Let important text wrap cleanly while keeping icons, amounts, and controls stable.
- Keep touch targets at least 44px and prevent the keyboard, dialogs, and bottom navigation from covering actions.
- Preserve the current warm palette, branding, wording, features, and information order.

## Verification
- Check the core pages at 360px and 402px phone widths.
- Check French, since its labels are often longer.
- Confirm there is no horizontal scrolling, clipped text, overlapping navigation, or inaccessible primary action.
- Run the existing TypeScript and production checks after the visual changes.

## Scope note
The public showcase and partner/admin screens will not be changed in this pass.
