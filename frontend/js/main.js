document.addEventListener('DOMContentLoaded', () => {
  // Navigation Scroll Effect
  const nav = document.querySelector('nav');
  const scrollBar = document.createElement('div');
  scrollBar.className = 'scroll-bar';
  document.body.appendChild(scrollBar);

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }

    // Scroll progress bar
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    scrollBar.style.width = scrolled + '%';
  });

  // Mobile Menu
  const hamburger = document.querySelector('.hamburger');
  const mobileNav = document.querySelector('.mobile-nav');
  const mobileOverlay = document.querySelector('.mobile-overlay');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      mobileNav.classList.add('open');
      mobileOverlay.classList.add('open');
    });
  }

  if (mobileOverlay) {
    mobileOverlay.addEventListener('click', () => {
      mobileNav.classList.remove('open');
      mobileOverlay.classList.remove('open');
    });
  }

  document.querySelectorAll('.mobile-nav a').forEach(link => {
    link.addEventListener('click', () => {
      mobileNav.classList.remove('open');
      mobileOverlay.classList.remove('open');
    });
  });

  // Scroll Reveal Animations
  const reveals = document.querySelectorAll('.reveal');
  const revealOptions = {
    threshold: 0.15,
    rootMargin: "0px 0px -50px 0px"
  };

  const revealOnScroll = new IntersectionObserver(function(entries, observer) {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    });
  }, revealOptions);

  reveals.forEach(reveal => {
    revealOnScroll.observe(reveal);
  });

  // FAQ Accordion
  const faqs = document.querySelectorAll('.faq-item');
  faqs.forEach(faq => {
    const question = faq.querySelector('.faq-q');
    question.addEventListener('click', () => {
      faq.classList.toggle('open');
      // close others
      faqs.forEach(other => {
        if (other !== faq) other.classList.remove('open');
      });
    });
  });

  // Pricing Toggle
  const toggle = document.querySelector('.toggle');
  const monthlyPrices = document.querySelectorAll('.price-m');
  const annualPrices = document.querySelectorAll('.price-y');

  if (toggle) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('on');
      const isAnnual = toggle.classList.contains('on');
      
      monthlyPrices.forEach(p => p.style.display = isAnnual ? 'none' : 'inline');
      annualPrices.forEach(p => p.style.display = isAnnual ? 'inline' : 'none');
    });
  }

  // Load CMS Data dynamically if available
  const apiCall = window.NexusAuth?.apiCall;
  
  if (apiCall) {
    // Load Features
    apiCall('/cms/features').then(res => {
      if (res.success && res.data.length > 0) {
        const grid = document.querySelector('.features-grid');
        if (grid && !grid.children.length) { // Only if empty
          grid.innerHTML = res.data.map(f => `
            <div class="feature-card reveal">
              <span class="feature-icon">${f.icon}</span>
              ${f.badge ? `<span class="feature-badge">${f.badge}</span>` : ''}
              <h3>${f.title}</h3>
              <p>${f.description}</p>
            </div>
          `).join('');
          
          // Re-observe new reveals
          document.querySelectorAll('.features-grid .reveal').forEach(r => revealOnScroll.observe(r));
        }
      }
    }).catch(e => console.log('CMS features not loaded:', e));

    // Load Testimonials
    apiCall('/cms/testimonials').then(res => {
      if (res.success && res.data.length > 0) {
        const track = document.querySelector('.testimonials-inner');
        if (track && !track.children.length) { // Only if empty
          // Duplicate for infinite marquee
          const items = [...res.data, ...res.data].map(t => `
            <div class="testimonial-card">
              <div class="t-stars">${'★'.repeat(t.rating)}${'☆'.repeat(5-t.rating)}</div>
              <p class="t-text">"${t.content}"</p>
              <div class="t-author">
                ${t.avatar_url ? 
                  `<img src="${t.avatar_url}" class="t-avatar" alt="${t.name}">` : 
                  `<div class="t-avatar">${t.name.charAt(0)}</div>`
                }
                <div class="t-info">
                  <div class="t-name">${t.name}</div>
                  <div class="t-role">${t.role}, ${t.company}</div>
                </div>
              </div>
            </div>
          `).join('');
          track.innerHTML = items;
        }
      }
    }).catch(e => console.log('CMS testimonials not loaded:', e));
  }

  // Contact Form Submission
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const msgDiv = document.getElementById('form-msg');
      
      const name = contactForm.name.value;
      const email = contactForm.email.value;
      const subject = contactForm.subject.value;
      const message = contactForm.message.value;
      
      btn.innerHTML = 'Sending...';
      btn.disabled = true;
      msgDiv.className = 'form-msg';
      msgDiv.style.display = 'none';

      try {
        const res = await window.NexusAuth.submitContact(name, email, subject, message);
        if (res.success) {
          msgDiv.textContent = res.message;
          msgDiv.classList.add('success');
          msgDiv.style.display = 'block';
          contactForm.reset();
        } else {
          msgDiv.textContent = res.message;
          msgDiv.classList.add('error');
          msgDiv.style.display = 'block';
        }
      } catch (err) {
        msgDiv.textContent = 'Network error. Please try again later.';
        msgDiv.classList.add('error');
        msgDiv.style.display = 'block';
      } finally {
        btn.innerHTML = 'Send Message <span>→</span>';
        btn.disabled = false;
      }
    });
  }

  // Newsletter Submission
  const nlForm = document.getElementById('newsletter-form');
  if (nlForm) {
    nlForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = nlForm.querySelector('input');
      const btn = nlForm.querySelector('button');
      const email = input.value;
      
      const originalText = btn.innerText;
      btn.innerText = '...';
      
      try {
        const res = await window.NexusAuth.subscribeNewsletter(email);
        alert(res.message);
        if (res.success) input.value = '';
      } catch (err) {
        alert('Failed to subscribe.');
      } finally {
        btn.innerText = originalText;
      }
    });
  }
});
