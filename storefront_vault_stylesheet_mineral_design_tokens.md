:root {
  --sfv-navy: #0F172A;
  --sfv-obsidian: #080D1A;
  --sfv-gold: #F59E0B;
  --sfv-gold-dark: #D99B26;
  --sfv-bronze: #B45309;
  --sfv-paper: #F8FAFC;
}

body {
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}

h1, h2, h3, .font-display {
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
}

.hero-backdrop-section {
  background-color: #060A12;
  background-image:
    radial-gradient(circle at 75% 35%, rgba(245, 158, 11, 0.16), transparent 48%),
    radial-gradient(circle at 18% 72%, rgba(56, 189, 248, 0.10), transparent 45%);
}

.gold-shimmer-text {
  background: linear-gradient(120deg, #FDE68A 0%, #F59E0B 48%, #FBBF24 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.card-elevated {
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
}

.card-elevated:hover {
  transform: translateY(-3px);
  box-shadow: 0 18px 36px -14px rgba(15, 23, 42, 0.14);
  border-color: rgba(245, 158, 11, 0.45);
}

.mineral-card {
  position: relative;
  overflow: hidden;
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}

.mineral-card:hover {
  transform: translateY(-4px);
  border-color: rgba(245, 158, 11, 0.55);
  box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.55);
}

.mineral-photo {
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.mineral-card:hover .mineral-photo {
  transform: scale(1.07);
}