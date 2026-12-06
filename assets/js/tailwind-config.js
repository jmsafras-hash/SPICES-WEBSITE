tailwind.config = {
  theme: {
    extend: {
      colors: {
        parchment: '#FAF6F0',
        sand: '#F2E9DC',
        'sand-dark': '#E6D8C5',
        espresso: '#1A120B',
        'espresso-soft': '#2B1F16',
        cinnamon: '#B84A27',
        'cinnamon-dark': '#963A1D',
        saffron: '#D49A2A',
        'saffron-light': '#E8BA5A',
        cardamom: '#2E4A36',
        'cardamom-light': '#3F654A',
        pepper: '#1E1610',
        nutmeg: '#635347',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        'warm': '0 18px 45px -15px rgba(26, 18, 11, 0.14)',
        'warm-lg': '0 28px 60px -15px rgba(26, 18, 11, 0.24)',
        'gold-glow': '0 0 35px rgba(212, 154, 42, 0.22)',
      },
      backgroundImage: {
        'spice-gradient': 'linear-gradient(135deg, #1A120B 0%, #2C1D12 50%, #1A120B 100%)',
      }
    }
  }
};
