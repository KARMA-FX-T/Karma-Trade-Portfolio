# Strategy Rooms - Responsive Design Reference

## 🎨 Color Palette (Professional Navy/Gold)
```css
--dark-bg: #0b1320          /* Deep navy background */
--card-bg: #1a3a52          /* Navy card background */
--gold-accent: #d4af37      /* Muted gold accent */
--light-accent: #3d7ca8     /* Light accent blue */
--accent: #2d5a7b           /* Secondary blue */
--text-primary: #e8eef7     /* Light text */
--text-secondary: #a8b5c8   /* Muted text */
--border-light: #3d5a7a     /* Border color */
```

## 📱 Responsive Breakpoints

### Mobile-First Design
```
320px ─────────────────┬────────────────────┬─ 768px ─────────────────┬───── 1920px+
 ↓                     ↓                    ↓                          ↓
Mobile             Tablet                Desktop                   Large Desktop
1 column           2 columns              3-6 columns               Full width
Small fonts        Medium fonts           Large fonts               Large fonts
Compact spacing    Normal spacing         Generous spacing          Premium spacing
```

## 🎯 Key Responsive Values

### Typography Scaling
```
Property              Mobile(320px)  →  Desktop(1920px)
─────────────────────────────────────────────────────
Hero H1              2.4rem         →  3.5rem
Hero Subtitle        1.1rem         →  1.4rem
Card Title           1.2rem         →  1.5rem
Body Text            0.95rem        →  1.15rem
Small Text           0.75rem        →  0.95rem
```

### Spacing Scaling
```
Property              Mobile(320px)  →  Desktop(1920px)
─────────────────────────────────────────────────────
Card Padding         1.5rem         →  2.5rem
Grid Gap             1.5rem         →  2rem
Header Padding       0.8rem         →  1.2rem
Footer Padding       2rem           →  3rem
Section Margin       1.5rem         →  3rem
```

### Icon/Component Sizing
```
Property              Mobile(320px)  →  Desktop(1920px)
─────────────────────────────────────────────────────
Logo                 48px           →  64px
Card Icon            60px           →  70px
Button Size          44px min       →  Auto
Touch Targets        44px           →  Auto
```

## 🎬 Clamp() Formula Guide

### How Clamp Works
```css
clamp(MIN, PREFERRED, MAX)
```

#### Example 1: Font Sizing
```css
font-size: clamp(1rem, 2vw, 1.5rem);
```
- Below 320px viewport: 1rem (minimum)
- 320px-1920px: scales with 2% of viewport width
- Above 1920px: 1.5rem (maximum)

#### Example 2: Padding
```css
padding: clamp(1rem, 3vw, 2rem);
```
- Small phones: 1rem comfortable padding
- Mid-range: scales smoothly
- Large screens: 2rem generous padding

## 📊 Grid Layout Behavior

### Strategy Cards Grid
```css
grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
gap: clamp(1.5rem, 3vw, 2rem);
```

| Screen Width | Columns | Behavior |
|─────────────|────────|─────────|
| 320px       | 1      | Full width card |
| 480px       | 1      | Full width card |
| 768px       | 2-3    | Adaptive columns |
| 1024px      | 3-4    | More columns |
| 1366px      | 4-5    | Full grid |
| 1920px      | 5-6    | Maximum columns |

## 🎨 CSS Classes Reference

### Header Classes
```
.site-header          → Sticky header with glass effect
.brand               → Logo + brand text container
.logo-img            → Responsive logo (48-64px)
.brand-text          → Brand title + subtitle
.menu-toggle         → Hamburger menu button
```

### Hero Section Classes
```
.strategy-hero       → Hero section container
.strategy-hero h1    → Main title (responsive)
.subtitle            → Subtitle text
.strategy-hero p     → Descriptive paragraph
```

### Card Section Classes
```
.strategies-grid     → Grid container (auto-fit, minmax)
.strategy-card       → Individual strategy card
.strategy-header     → Icon + title container
.strategy-icon       → Icon box (60-70px)
.strategy-description → Card description text
.strategy-stats      → Stats 2-column grid
.btn-join            → Join button (full width mobile)
```

### Community Section Classes
```
.community-section   → CTA section with gradient
.cta-buttons         → Button container (flex)
.btn-primary-alt     → Primary CTA button
.btn-secondary-alt   → Secondary CTA button
```

### Footer Classes
```
.site-footer         → Footer container
.footer-content      → Footer content grid
.social-links        → Social media links
```

## 🔄 Animation Classes

```css
@keyframes slideInUp {
  from: opacity 0, translateY(30px)
  to: opacity 1, translateY(0)
}

@keyframes glow {
  0%, 100%: box-shadow 15px glow
  50%: box-shadow 30px glow
}
```

## 💻 Media Query Breakpoints

### 768px - Tablet to Desktop Breakpoint
- Cards: 1 column → 2-3 columns
- Buttons: Full width → Inline
- Spacing: Compact → Generous
- Typography: Already responsive via clamp()

### 480px - Phone Optimization
- Further size reductions
- Minimum spacing maintained
- Enhanced touch targets
- Optimized for small screens

## 🚀 Performance Tips

1. **Use Clamp() Instead of Media Queries**
   - No breakpoint jumps
   - Smooth scaling
   - Less CSS code

2. **Flexbox for Flexibility**
   - Automatic wrapping
   - Equal distribution
   - No floats needed

3. **CSS Grid with Auto-Fit**
   - Responsive columns
   - No hardcoded breakpoints
   - Natural reflow

4. **Touch-Friendly Targets**
   - Minimum 44×44px buttons
   - Adequate spacing between elements
   - Easy tap targets on mobile

## 🎯 Testing Viewport Sizes

```
iPhone SE (1st gen)   → 320 × 568
iPhone 6/7/8          → 375 × 667
iPhone XS Max         → 414 × 896
Pixel 3               → 412 × 846
iPad Air              → 768 × 1024
iPad Pro 12.9"        → 1024 × 1366
Laptop                → 1366 × 768
Desktop               → 1920 × 1080
Large Monitor         → 2560 × 1440
```

## ✨ Design Features Preserved

✅ Premium shadows (multiple layers)
✅ Glass morphism effects (backdrop blur)
✅ Gradient backgrounds
✅ Smooth animations
✅ Hover effects (desktop)
✅ Professional color scheme
✅ Typography hierarchy
✅ Icon system
✅ Button states
✅ Accessibility features

## 📝 Responsive Checklist

Before deploying:
- [ ] Tested on 320px (mobile)
- [ ] Tested on 768px (tablet)
- [ ] Tested on 1920px (desktop)
- [ ] All text readable without zoom
- [ ] Buttons touch-friendly (44px+)
- [ ] No horizontal scrolling
- [ ] Images load properly
- [ ] No layout shifts
- [ ] Animations smooth
- [ ] Colors contrast okay
- [ ] Links hover visible
- [ ] Mobile menu works

## 🎓 Key Principles

1. **Mobile-First**: Start with mobile, enhance for desktop
2. **Fluid Scaling**: Use clamp() for smooth transitions
3. **Flexible Grids**: Use auto-fit, minmax for automatic columns
4. **Touch-Friendly**: 44px minimum targets
5. **Performance**: Minimize media queries, use modern CSS
6. **Accessibility**: Semantic HTML, ARIA labels, focus states
7. **Progressive Enhancement**: Works without JavaScript
8. **Testing**: Test on real devices, not just browser dev tools

---

**Reference Version**: 1.0
**Last Updated**: 2025
**Status**: Production Ready ✅
