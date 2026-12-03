/**
 * StoreFront Vault — Frontend Controller & Django REST Sync
 * ==========================================================
 * Handles:
 * 1. Client Authentication & Account Creation -> Opens directly to Overview
 * 2. UK (£ GBP) & US ($ USD) Real-Time Payments + Webhook Simulation
 * 3. Client Mineral / Bullion Allocation & Physical Vault Intake
 * 4. Document Vault, Direct Custody Messages & Settings
 * 5. Hidden Treasury Admin Portal Gate & Reconciliation Controls
 */

const DJANGO_API_BASE = 'http://127.0.0.1:8000/api';
const USD_RATE = 1.27;

let overviewCurrency = 'GBP';
let djangoConnected = false;
let adminUnlocked = false;
let activeClient = null;

const DEMO_CLIENT = {
  vaultId: 'SFV-UK-84920',
  name: 'Sofia Condon',
  email: 'sofia@storefrontvault.co.uk',
  accountType: 'Client Account',
  company: 'Condon Private Holdings Ltd',
  currency: 'GBP',
  totalGbp: 1248500,
  cashGbp: 84200,
  holdings: [
    {
      lot: '10 × 1kg LBMA Gold Bars (#SFV-8801–8810)',
      location: 'London Mayfair Vault',
      qty: '10.00 kg (999.9)',
      gbp: 685000,
      status: 'Allocated & Insured'
    },
    {
      lot: '50 × 1oz Britannia Gold Coins',
      location: 'City of London Vault',
      qty: '50.00 oz (999.9)',
      gbp: 108500,
      status: 'Allocated & Insured'
    },
    {
      lot: 'Platinum Sponge Industrial Lot (#PT-412)',
      location: 'Birmingham Midlands Facility',
      qty: '8.50 kg (999.5)',
      gbp: 220800,
      status: 'Allocated & Insured'
    },
    {
      lot: 'Strategic Neodymium Oxide Reserve (#ND-19)',
      location: 'Birmingham Midlands Facility',
      qty: '250.00 kg',
      gbp: 150000,
      status: 'Allocated & Insured'
    }
  ],
  payments: [
    {
      ref: 'UK-FPS-90412',
      rail: 'UK Faster Payments (FPS)',
      details: 'Barclays UK Escrow Deposit',
      amountText: '£45,000.00',
      status: 'Settled (Real-Time)'
    },
    {
      ref: 'US-FED-77120',
      rail: 'US Fedwire Domestic Wire',
      details: 'JPMorgan NY Bullion Allocation',
      amountText: '$60,000.00',
      status: 'Settled (Real-Time)'
    },
    {
      ref: 'UK-CHAPS-88310',
      rail: 'Bank of England CHAPS',
      details: 'Mayfair Vault Annual Insurance & Storage',
      amountText: '£12,400.00',
      status: 'Settled'
    }
  ],
  documents: [
    {
      id: 'DOC-UK-001',
      category: 'Vault Certificate',
      title: 'Segregated Gold Bullion Certificate (10kg)',
      date: '14 Nov 2026',
      body: 'Certifies 10 × 1kg 999.9 fine LBMA gold bars held under segregated client custody in London Mayfair Vault under Vault ID SFV-UK-84920.'
    },
    {
      id: 'DOC-UK-002',
      category: 'Insurance Policy',
      title: "Lloyd's of London All-Risk Custody Schedule",
      date: '01 Nov 2026',
      body: "Confirms 100% full-replacement-value underwriting under Lloyd's Syndicate Cover Note #LL-UK-992410."
    },
    {
      id: 'DOC-UK-003',
      category: 'Assay Report',
      title: 'Independent UK Assay & Weight Verification',
      date: '22 Oct 2026',
      body: 'Verified ultrasonic and XRF purity certification confirming 999.9 fineness across all allocated gold lots.'
    },
    {
      id: 'DOC-UK-004',
      category: 'Settlement Receipt',
      title: 'UK Faster Payments Settlement Receipt (£45,000)',
      date: '18 Oct 2026',
      body: 'Confirmed receipt of £45,000.00 via Barclays Bank PLC Sort Code 20-26-78 into segregated client escrow.'
    },
    {
      id: 'DOC-US-005',
      category: 'Settlement Receipt',
      title: 'US Fedwire Escrow Confirmation ($60,000)',
      date: '09 Oct 2026',
      body: 'Confirmed receipt of $60,000.00 via JPMorgan Chase ABA 021000021 for cross-border bullion settlement.'
    },
    {
      id: 'DOC-UK-006',
      category: 'Custody Agreement',
      title: 'Master UK Bullion & Minerals Storage Deed',
      date: '01 Sep 2026',
      body: 'Executed bailment and segregated vault custody agreement governed by the laws of England and Wales.'
    }
  ],
  messages: [
    {
      sender: 'Custody Desk (London)',
      time: '09:15 GMT',
      text: 'Good morning Sofia — your UK GBP and US USD real-time settlement rails are active and all 6 custody certificates are verified.'
    },
    {
      sender: 'You',
      time: '09:18 GMT',
      text: 'Thank you. Please confirm once our next allocated rare earth and gold lot is verified.'
    }
  ],
  auditLogs: [
    '[AUTH] Client session verified for SFV-UK-84920 via Django TokenAuth',
    '[SETTLEMENT] UK-FPS-90412 (£45,000.00) reconciled on Barclays UK Escrow',
    '[SETTLEMENT] US-FED-77120 ($60,000.00) reconciled on JPMorgan Chase ABA 021000021'
  ]
};

// ---------------------------------------------------------------------------
// Django REST API Helper (Auto-falls back gracefully when offline)
// ---------------------------------------------------------------------------

async function syncDjangoApi(endpoint, method = 'GET', payload = null) {
  try {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (payload) opts.body = JSON.stringify(payload);
    const response = await fetch(DJANGO_API_BASE + endpoint, opts);
    if (!response.ok) return null;
    djangoConnected = true;
    updateApiBadge();
    return await response.json();
  } catch (_err) {
    djangoConnected = false;
    updateApiBadge();
    return null;
  }
}

function updateApiBadge() {
  const txt = document.getElementById('api-connection-text');
  if (!txt) return;
  txt.textContent = djangoConnected
    ? 'Django Backend Connected: SQLite/PostgreSQL Live Persistence Active'
    : 'Django Backend Ready: Run python vault_backend.py runserver (Offline Fallback Active)';
}

// ---------------------------------------------------------------------------
// Navigation & Authentication Modals
// ---------------------------------------------------------------------------

function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  if (menu) menu.classList.toggle('hidden');
}

function closeMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  if (menu) menu.classList.add('hidden');
}

function openAuthModal(mode = 'login') {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.style.display = 'flex';
  modal.classList.remove('hidden');
  switchAuthTab(mode);
}

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.style.display = 'none';
  modal.classList.add('hidden');
}

function switchAuthTab(mode) {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  const heading = document.getElementById('auth-modal-heading');

  if (!loginForm || !signupForm || !tabLogin || !tabSignup) return;

  if (mode === 'signup') {
    loginForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    tabSignup.className = 'py-2 rounded-lg text-xs font-bold bg-[#0F172A] text-white';
    tabLogin.className = 'py-2 rounded-lg text-xs font-bold text-slate-700 hover:text-[#0F172A]';
    if (heading) heading.textContent = 'Create a Vault Account';
  } else {
    signupForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    tabLogin.className = 'py-2 rounded-lg text-xs font-bold bg-[#0F172A] text-white';
    tabSignup.className = 'py-2 rounded-lg text-xs font-bold text-slate-700 hover:text-[#0F172A]';
    if (heading) heading.textContent = 'Log In to Client Portal';
  }
}

function toggleSignupCompany() {
  const type = document.getElementById('signup-type')?.value;
  const wrap = document.getElementById('signup-company-wrap');
  if (!wrap) return;
  wrap.classList.toggle('hidden', type !== 'Corporate / SME');
}

function handleLoginSubmit(event) {
  event.preventDefault();
  const identifier = (document.getElementById('login-identifier')?.value || '').trim();
  const savedRaw = localStorage.getItem('sfv_active_client');
  let client = null;

  if (savedRaw) {
    try {
      const parsed = JSON.parse(savedRaw);
      if (
        parsed &&
        ((parsed.email && parsed.email.toLowerCase() === identifier.toLowerCase()) ||
          (parsed.vaultId && parsed.vaultId.toLowerCase() === identifier.toLowerCase()))
      ) {
        client = parsed;
      }
    } catch (_e) {
      client = null;
    }
  }

  if (!client) {
    if (identifier.toLowerCase().includes('sofia') || identifier.toLowerCase().includes('84920')) {
      client = JSON.parse(JSON.stringify(DEMO_CLIENT));
    } else {
      const inferredName = identifier.includes('@')
        ? identifier.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Vault Client';
      client = {
        vaultId: 'SFV-UK-' + Math.floor(10000 + Math.random() * 89999),
        name: inferredName,
        email: identifier.includes('@') ? identifier : 'client@storefrontvault.co.uk',
        accountType: 'Individual Private Client',
        company: '',
        currency: 'GBP',
        totalGbp: 0,
        cashGbp: 0,
        holdings: [],
        payments: [],
        documents: JSON.parse(JSON.stringify(DEMO_CLIENT.documents)),
        messages: [
          {
            sender: 'Custody Desk (London)',
            time: 'Just now',
            text: `Welcome back ${inferredName}. Your UK & US settlement rails are ready.`
          }
        ],
        auditLogs: [`[LOGIN] Authenticated ${inferredName} into StoreFront Vault Client Portal`]
      };
    }
  }

  activeClient = client;
  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  syncDjangoApi('/auth/login/', 'POST', { identifier, email: client.email, name: client.name });
  closeAuthModal();
  enterClientPortal('overview');
}

function handleSignupSubmit(event) {
  event.preventDefault();
  const accountType = document.getElementById('signup-type')?.value || 'Individual Private Client';
  const fullName = (document.getElementById('signup-name')?.value || '').trim();
  const company = (document.getElementById('signup-company')?.value || '').trim();
  const email = (document.getElementById('signup-email')?.value || '').trim();

  if (!fullName || !email) return;

  activeClient = {
    vaultId: 'SFV-UK-' + Math.floor(10000 + Math.random() * 89999),
    name: fullName,
    email,
    accountType,
    company,
    currency: 'GBP',
    totalGbp: 0,
    cashGbp: 0,
    holdings: [],
    payments: [],
    documents: JSON.parse(JSON.stringify(DEMO_CLIENT.documents)),
    messages: [
      {
        sender: 'Custody Desk (London)',
        time: 'Just now',
        text: `Welcome ${fullName}! Your vault account is active. Use Shipping & Payment to fund via UK (£) or US ($) rails.`
      }
    ],
    auditLogs: [`[REGISTER] Created Django VaultClient ${fullName} (${accountType})`]
  };

  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  syncDjangoApi('/auth/register/', 'POST', activeClient);
  closeAuthModal();
  enterClientPortal('overview');
}

function openDemoClientPortal() {
  activeClient = JSON.parse(JSON.stringify(DEMO_CLIENT));
  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  closeAuthModal();
  enterClientPortal('overview');
}

function enterClientPortal(initialTab = 'overview') {
  const publicSite = document.getElementById('public-site');
  const topBar = document.getElementById('top-security-bar');
  const portal = document.getElementById('client-portal');

  if (publicSite) publicSite.style.display = 'none';
  if (topBar) topBar.style.display = 'none';
  if (portal) {
    portal.style.display = 'flex';
    portal.classList.remove('hidden');
  }

  renderPortalClientData();
  switchPortalTab(initialTab);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function returnToPublicSite() {
  const publicSite = document.getElementById('public-site');
  const topBar = document.getElementById('top-security-bar');
  const portal = document.getElementById('client-portal');

  if (portal) {
    portal.style.display = 'none';
    portal.classList.add('hidden');
  }
  if (topBar) topBar.style.display = 'block';
  if (publicSite) publicSite.style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function logoutClient() {
  activeClient = null;
  adminUnlocked = false;
  localStorage.removeItem('sfv_active_client');
  returnToPublicSite();
}

function switchPortalTab(tabName) {
  if (tabName === 'admin' && !adminUnlocked) {
    openAdminGateModal();
    return;
  }

  document.querySelectorAll('.portal-view').forEach((sec) => sec.classList.add('hidden'));
  const target = document.getElementById('portal-view-' + tabName);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.portal-nav-btn').forEach((btn) => {
    const isTarget = btn.getAttribute('data-portal-tab') === tabName;
    btn.className = isTarget
      ? 'portal-nav-btn shrink-0 w-auto lg:w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors bg-[#D99B26] text-[#0F172A]'
      : 'portal-nav-btn shrink-0 w-auto lg:w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors text-slate-200 hover:bg-slate-800';
  });
}

// ---------------------------------------------------------------------------
// Restricted Admin Gate
// ---------------------------------------------------------------------------

function openAdminGateModal() {
  const modal = document.getElementById('admin-gate-modal');
  const err = document.getElementById('admin-gate-error');
  if (err) err.classList.add('hidden');
  if (modal) {
    modal.style.display = 'flex';
    modal.classList.remove('hidden');
  }
}

function closeAdminGateModal() {
  const modal = document.getElementById('admin-gate-modal');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.add('hidden');
  }
}

function handleAdminGateSubmit(event) {
  event.preventDefault();
  const code = (document.getElementById('admin-passcode-input')?.value || '').trim();
  const err = document.getElementById('admin-gate-error');

  if (code === 'VAULT-ADMIN-2026' || code === 'vaultadmin2026') {
    adminUnlocked = true;
    closeAdminGateModal();
    if (!activeClient) {
      activeClient = JSON.parse(JSON.stringify(DEMO_CLIENT));
    }
    enterClientPortal('admin');
  } else if (err) {
    err.classList.remove('hidden');
  }
}

// ---------------------------------------------------------------------------
// Overview & Holdings Rendering
// ---------------------------------------------------------------------------

function formatCurrencyValue(gbpAmount, currency) {
  const val = currency === 'USD' ? gbpAmount * USD_RATE : gbpAmount;
  const symbol = currency === 'USD' ? '$' : '£';
  return symbol + val.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function setOverviewCurrency(currency) {
  overviewCurrency = currency;
  const btnGbp = document.getElementById('curr-btn-gbp');
  const btnUsd = document.getElementById('curr-btn-usd');
  if (btnGbp && btnUsd) {
    btnGbp.className =
      currency === 'GBP'
        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0F172A] text-white'
        : 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100';
    btnUsd.className =
      currency === 'USD'
        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0F172A] text-white'
        : 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100';
  }
  renderOverview();
}

function renderPortalClientData() {
  if (!activeClient) return;
  const initial = (activeClient.name || 'C').trim().charAt(0).toUpperCase();
  const avatarEl = document.getElementById('portal-avatar');
  const nameEl = document.getElementById('portal-user-name');
  const roleEl = document.getElementById('portal-user-role');
  const welcomeEl = document.getElementById('overview-welcome');
  const subEl = document.getElementById('overview-subtitle');

  if (avatarEl) avatarEl.textContent = initial;
  if (nameEl) nameEl.textContent = activeClient.name;
  if (roleEl) roleEl.textContent = `${activeClient.accountType || 'Client Account'} • ${activeClient.vaultId}`;
  if (welcomeEl) welcomeEl.textContent = `Welcome, ${activeClient.name}`;
  if (subEl) {
    const compText = activeClient.company ? ` • ${activeClient.company}` : '';
    subEl.textContent = `Vault ID: ${activeClient.vaultId}${compText} • Segregated UK Custody & Real-Time Settlement`;
  }

  const sName = document.getElementById('settings-name');
  const sEmail = document.getElementById('settings-email');
  const sCompany = document.getElementById('settings-company');
  const sCurr = document.getElementById('settings-currency');
  if (sName) sName.value = activeClient.name || '';
  if (sEmail) sEmail.value = activeClient.email || '';
  if (sCompany) sCompany.value = activeClient.company || '';
  if (sCurr) sCurr.value = activeClient.currency || 'GBP';

  renderOverview();
  renderPaymentsLedger();
  renderDocuments();
  renderMessages();
  renderAdminPortal();
}

function renderOverview() {
  if (!activeClient) return;
  const holdings = activeClient.holdings || [];
  const holdingsTotal = holdings.reduce((sum, h) => sum + (Number(h.gbp) || 0), 0);
  const totalValGbp = holdingsTotal + (Number(activeClient.cashGbp) || 0);

  const kpiTotal = document.getElementById('kpi-total-value');
  const kpiLots = document.getElementById('kpi-lots-count');
  const kpiCash = document.getElementById('kpi-cash-balance');

  if (kpiTotal) kpiTotal.textContent = formatCurrencyValue(totalValGbp, overviewCurrency);
  if (kpiLots) kpiLots.textContent = `${holdings.length} ${holdings.length === 1 ? 'Lot' : 'Lots'}`;
  if (kpiCash) kpiCash.textContent = formatCurrencyValue(Number(activeClient.cashGbp) || 0, overviewCurrency);

  const tbody = document.getElementById('overview-holdings-body');
  if (!tbody) return;
  if (holdings.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="py-8 px-5 text-center text-sm text-slate-500">
          No bullion or mineral lots allocated yet. Fund your account via <strong>Shipping &amp; Payment</strong> (UK £ or US $) or register a mineral lot under <strong>Allocate &amp; Deposit</strong>.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = holdings
    .map(
      (h) => `
      <tr>
        <td class="py-3.5 px-5 font-semibold text-[#0F172A]">${h.lot}</td>
        <td class="py-3.5 px-5 text-slate-600">${h.location}</td>
        <td class="py-3.5 px-5 text-slate-700">${h.qty}</td>
        <td class="py-3.5 px-5 font-bold text-[#0F172A]">${formatCurrencyValue(Number(h.gbp) || 0, overviewCurrency)}</td>
        <td class="py-3.5 px-5"><span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">${h.status}</span></td>
      </tr>
    `
    )
    .join('');
}

// ---------------------------------------------------------------------------
// Real-Time UK (£) & US ($) Payments + Webhook Simulation
// ---------------------------------------------------------------------------

function switchPaymentRegion(region) {
  const ukPanel = document.getElementById('payment-panel-uk');
  const usPanel = document.getElementById('payment-panel-us');
  const ukTab = document.getElementById('rail-tab-uk');
  const usTab = document.getElementById('rail-tab-us');

  if (!ukPanel || !usPanel || !ukTab || !usTab) return;

  if (region === 'US') {
    ukPanel.classList.add('hidden');
    usPanel.classList.remove('hidden');
    usTab.className = 'px-4 py-2.5 rounded-xl text-sm font-bold bg-[#0F172A] text-white';
    ukTab.className = 'px-4 py-2.5 rounded-xl text-sm font-bold bg-white text-[#0F172A] border border-slate-300';
  } else {
    usPanel.classList.add('hidden');
    ukPanel.classList.remove('hidden');
    ukTab.className = 'px-4 py-2.5 rounded-xl text-sm font-bold bg-[#0F172A] text-white';
    usTab.className = 'px-4 py-2.5 rounded-xl text-sm font-bold bg-white text-[#0F172A] border border-slate-300';
  }
}

function handlePaymentSubmit(event, region, symbol) {
  event.preventDefault();
  if (!activeClient) return;

  const isUK = region === 'UK';
  const rail = document.getElementById(isUK ? 'uk-rail-select' : 'us-rail-select')?.value || '';
  const rawAmt = parseFloat(document.getElementById(isUK ? 'uk-amount-input' : 'us-amount-input')?.value || '0');
  const note = (document.getElementById(isUK ? 'uk-note-input' : 'us-note-input')?.value || '').trim();

  if (!rawAmt || rawAmt <= 0) return;

  const isInstant = rail.toLowerCase().includes('instant') || rail.toLowerCase().includes('faster');
  const ref = `${region}-${Math.floor(100000 + Math.random() * 899999)}`;
  const formattedAmt = symbol + rawAmt.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const statusLabel = isInstant ? 'Settled (Real-Time)' : 'Submitted (Clearing)';

  activeClient.payments = activeClient.payments || [];
  activeClient.payments.unshift({
    ref,
    rail,
    details: note || `${region} Vault Settlement`,
    amountText: formattedAmt,
    status: statusLabel
  });

  const gbpEquivalent = region === 'UK' ? rawAmt : rawAmt / USD_RATE;
  activeClient.cashGbp = (Number(activeClient.cashGbp) || 0) + gbpEquivalent;
  activeClient.auditLogs = activeClient.auditLogs || [];
  activeClient.auditLogs.unshift(`[PAYMENT] ${ref} (${rail}) ${formattedAmt} -> ${statusLabel}`);

  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  syncDjangoApi('/payments/create/', 'POST', {
    vault_id: activeClient.vaultId,
    reference: ref,
    region,
    rail,
    details: note || `${region} Vault Settlement`,
    amount_display: formattedAmt,
    gbp_equivalent: gbpEquivalent,
    instant: isInstant
  });

  renderPaymentsLedger();
  renderOverview();
  renderAdminPortal();
  event.target.reset();
}

function simulateIncomingRealtimePayment() {
  if (!activeClient) return;
  const isUK = overviewCurrency === 'GBP';
  const ref = `RT-${isUK ? 'UK' : 'US'}-${Math.floor(100000 + Math.random() * 899999)}`;
  const amt = isUK ? 15000 : 20000;
  const amountText = isUK
    ? `£${amt.toLocaleString('en-GB', { minimumFractionDigits: 2 })}`
    : `$${amt.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const rail = isUK ? 'UK Faster Payments (Webhook)' : 'US Fedwire Instant (Webhook)';
  const gbpEq = isUK ? amt : amt / USD_RATE;

  activeClient.payments = activeClient.payments || [];
  activeClient.payments.unshift({
    ref,
    rail,
    details: 'Real-Time Bank / Stripe Webhook Credit',
    amountText,
    status: 'Settled (Real-Time)'
  });
  activeClient.cashGbp = (Number(activeClient.cashGbp) || 0) + gbpEq;
  activeClient.auditLogs = activeClient.auditLogs || [];
  activeClient.auditLogs.unshift(`[WEBHOOK] ${ref} (${amountText}) settled into ${activeClient.vaultId}`);

  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  syncDjangoApi('/payments/webhook/', 'POST', {
    vault_id: activeClient.vaultId,
    reference: ref,
    region: isUK ? 'UK' : 'US',
    rail,
    amount_display: amountText,
    gbp_equivalent: gbpEq
  });

  renderPaymentsLedger();
  renderOverview();
  renderAdminPortal();
}

function renderPaymentsLedger() {
  const tbody = document.getElementById('payments-ledger-body');
  if (!tbody || !activeClient) return;
  const list = activeClient.payments || [];
  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-6 px-5 text-center text-xs text-slate-500">No payments submitted yet. Use the UK (£) or US ($) forms above to fund your vault.</td></tr>`;
    return;
  }
  tbody.innerHTML = list
    .map((p) => {
      const settled = p.status.includes('Settled');
      return `
      <tr>
        <td class="py-3 px-5 font-mono text-xs font-bold text-[#0F172A]">${p.ref}</td>
        <td class="py-3 px-5 font-semibold text-slate-800">${p.rail}</td>
        <td class="py-3 px-5 text-slate-600">${p.details}</td>
        <td class="py-3 px-5 font-bold text-[#0F172A]">${p.amountText}</td>
        <td class="py-3 px-5"><span class="px-2.5 py-1 rounded-full text-xs font-semibold ${settled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">${p.status}</span></td>
      </tr>
    `;
    })
    .join('');
}

// ---------------------------------------------------------------------------
// Client Mineral Allocation & Physical Deposit
// ---------------------------------------------------------------------------

function handleClientAllocateOrDeposit(event) {
  event.preventDefault();
  if (!activeClient) return;

  const actionType = document.getElementById('alloc-action-type')?.value || 'Allocate From Settlement Balance';
  const mineralType = document.getElementById('alloc-mineral-type')?.value || 'LBMA Fine Gold Bullion (999.9)';
  const lotRef = (document.getElementById('alloc-lot-ref')?.value || '').trim();
  const weight = (document.getElementById('alloc-weight')?.value || '').trim();
  const facility = document.getElementById('alloc-vault-facility')?.value || 'London Mayfair Vault';
  const valGbp = parseFloat(document.getElementById('alloc-valuation-gbp')?.value || '0') || 0;
  const fb = document.getElementById('alloc-feedback');

  if (!lotRef || !weight || valGbp <= 0) return;

  if (actionType === 'Allocate From Settlement Balance') {
    const available = Number(activeClient.cashGbp || 0);
    if (valGbp > available) {
      if (fb) {
        fb.className = 'text-sm font-medium text-amber-800 bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5';
        fb.textContent = `Insufficient settlement cash (${formatCurrencyValue(available, overviewCurrency)} available). Fund via Shipping & Payment first or choose "Deposit Physical Mineral / Bullion".`;
        fb.classList.remove('hidden');
      }
      return;
    }
    activeClient.cashGbp = available - valGbp;
  }

  const lotTitle = `${mineralType} — ${lotRef}`;
  activeClient.holdings = activeClient.holdings || [];
  activeClient.holdings.unshift({
    lot: lotTitle,
    location: facility,
    qty: weight,
    gbp: valGbp,
    status: actionType === 'Allocate From Settlement Balance' ? 'Allocated & Insured' : 'Intake Verified (Assay/Vault)'
  });

  activeClient.auditLogs = activeClient.auditLogs || [];
  activeClient.auditLogs.unshift(`[CLIENT-ALLOC] ${actionType}: ${lotTitle} (${weight}) at ${facility}`);

  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  syncDjangoApi('/admin/holdings/allocate/', 'POST', {
    vault_id: activeClient.vaultId,
    lot: lotTitle,
    location: facility,
    qty: weight,
    gbp: valGbp
  });

  renderOverview();
  renderAdminPortal();

  if (fb) {
    fb.className = 'text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5';
    fb.textContent = `Confirmed "${lotTitle}" (${weight}) in ${facility}. Updated in your Client Overview.`;
    fb.classList.remove('hidden');
  }
  event.target.reset();
}

// ---------------------------------------------------------------------------
// Admin Portal Controls
// ---------------------------------------------------------------------------

function renderAdminPortal() {
  if (!activeClient) return;
  const payments = activeClient.payments || [];
  const pendingCount = payments.filter((p) => !p.status.includes('Settled')).length;
  const settledCount = payments.filter((p) => p.status.includes('Settled')).length;

  const pEl = document.getElementById('admin-kpi-pending');
  const sEl = document.getElementById('admin-kpi-settled');
  if (pEl) pEl.textContent = String(pendingCount);
  if (sEl) sEl.textContent = String(settledCount);

  const tbody = document.getElementById('admin-payments-body');
  if (tbody) {
    tbody.innerHTML = payments
      .map((p, idx) => {
        const isSettled = p.status.includes('Settled');
        return `
        <tr>
          <td class="py-3 px-4 font-mono text-xs font-bold text-[#0F172A]">${p.ref}</td>
          <td class="py-3 px-4 text-xs text-slate-700">${p.rail}</td>
          <td class="py-3 px-4 font-bold text-[#0F172A]">${p.amountText}</td>
          <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-xs font-semibold ${isSettled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">${p.status}</span></td>
          <td class="py-3 px-4">
            ${
              isSettled
                ? '<span class="text-xs text-slate-400 font-semibold">Reconciled</span>'
                : `<button type="button" onclick="approveAdminPayment(${idx})" class="px-3 py-1 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-amber-300 text-xs font-bold">Approve &amp; Settle</button>`
            }
          </td>
        </tr>
      `;
      })
      .join('');
  }

  const logEl = document.getElementById('admin-audit-log');
  if (logEl) {
    const logs = activeClient.auditLogs || DEMO_CLIENT.auditLogs;
    logEl.innerHTML = logs.map((line) => `<div>&gt; ${line}</div>`).join('');
  }
}

function approveAdminPayment(index) {
  if (!activeClient || !activeClient.payments || !activeClient.payments[index]) return;
  const item = activeClient.payments[index];
  item.status = 'Settled (Treasury Approved)';
  activeClient.auditLogs = activeClient.auditLogs || [];
  activeClient.auditLogs.unshift(`[ADMIN] Approved & settled ${item.ref} (${item.amountText})`);
  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  syncDjangoApi('/admin/payments/approve/', 'POST', { reference: item.ref, vault_id: activeClient.vaultId });
  renderPaymentsLedger();
  renderAdminPortal();
}

function handleAdminAllocateSubmit(event) {
  event.preventDefault();
  if (!activeClient) return;
  const lot = (document.getElementById('admin-lot-name')?.value || '').trim();
  const location = document.getElementById('admin-lot-location')?.value || 'London Mayfair Vault';
  const qty = (document.getElementById('admin-lot-qty')?.value || '').trim();
  const gbp = parseFloat(document.getElementById('admin-lot-gbp')?.value || '0') || 0;
  if (!lot || gbp <= 0) return;

  activeClient.holdings = activeClient.holdings || [];
  activeClient.holdings.unshift({ lot, location, qty, gbp, status: 'Allocated & Insured' });
  activeClient.auditLogs = activeClient.auditLogs || [];
  activeClient.auditLogs.unshift(`[ADMIN-ALLOC] Allocated ${lot} (£${gbp.toLocaleString('en-GB')}) to ${activeClient.vaultId}`);

  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  syncDjangoApi('/admin/holdings/allocate/', 'POST', { vault_id: activeClient.vaultId, lot, location, qty, gbp });
  renderOverview();
  renderAdminPortal();
  event.target.reset();
}

// ---------------------------------------------------------------------------
// Document Vault, Messages, Settings & FAQ
// ---------------------------------------------------------------------------

function renderDocuments() {
  const grid = document.getElementById('documents-grid');
  if (!grid || !activeClient) return;
  const docs = activeClient.documents || DEMO_CLIENT.documents;
  grid.innerHTML = docs
    .map(
      (d, idx) => `
      <div class="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">${d.category}</span>
          <h3 class="font-display font-bold text-base text-[#0F172A] mt-1">${d.title}</h3>
          <p class="text-xs text-slate-500 mt-1">Issued: ${d.date}</p>
        </div>
        <button type="button" onclick="openDocPreview(${idx})" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] font-semibold text-xs">
          Inspect Certificate
        </button>
      </div>
    `
    )
    .join('');
}

function openDocPreview(idx) {
  const docs = (activeClient && activeClient.documents) || DEMO_CLIENT.documents;
  const doc = docs[idx];
  if (!doc) return;
  document.getElementById('doc-preview-title').textContent = doc.title;
  document.getElementById('doc-preview-meta').textContent = `${doc.id} • ${doc.category} • ${doc.date}`;
  document.getElementById('doc-preview-body').textContent = doc.body;
  document.getElementById('doc-preview-panel').classList.remove('hidden');
}

function closeDocPreview() {
  document.getElementById('doc-preview-panel')?.classList.add('hidden');
}

function renderMessages() {
  const thread = document.getElementById('messages-thread');
  if (!thread || !activeClient) return;
  const msgs = activeClient.messages || [];
  thread.innerHTML = msgs
    .map((m) => {
      const isUser = m.sender === 'You';
      return `
        <div class="p-3.5 rounded-xl border ${isUser ? 'bg-amber-50 border-amber-200 ml-6' : 'bg-[#F8FAFC] border-slate-200 mr-6'}">
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="font-bold text-[#0F172A]">${m.sender}</span>
            <span class="text-slate-500">${m.time}</span>
          </div>
          <p class="text-sm text-slate-700">${m.text}</p>
        </div>
      `;
    })
    .join('');
}

function handleMessageSubmit(event) {
  event.preventDefault();
  if (!activeClient) return;
  const input = document.getElementById('portal-message-input');
  const text = (input?.value || '').trim();
  if (!text) return;
  activeClient.messages = activeClient.messages || [];
  activeClient.messages.push({ sender: 'You', time: 'Just now', text });
  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  if (input) input.value = '';
  renderMessages();
}

function handleSettingsSubmit(event) {
  event.preventDefault();
  if (!activeClient) return;
  activeClient.name = (document.getElementById('settings-name')?.value || activeClient.name).trim();
  activeClient.email = (document.getElementById('settings-email')?.value || activeClient.email).trim();
  activeClient.company = (document.getElementById('settings-company')?.value || '').trim();
  activeClient.currency = document.getElementById('settings-currency')?.value || 'GBP';
  overviewCurrency = activeClient.currency;

  localStorage.setItem('sfv_active_client', JSON.stringify(activeClient));
  renderPortalClientData();

  const fb = document.getElementById('settings-feedback');
  if (fb) {
    fb.textContent = 'Client profile & currency preferences saved.';
    fb.classList.remove('hidden');
  }
}

function toggleFaq(index) {
  const body = document.getElementById('faq-body-' + index);
  const icon = document.getElementById('faq-icon-' + index);
  if (!body) return;
  const isHidden = body.classList.contains('hidden');
  body.classList.toggle('hidden', !isHidden);
  if (icon) icon.textContent = isHidden ? '−' : '+';
}

function handleContactSubmit(event) {
  event.preventDefault();
  const name = (document.getElementById('contact-name')?.value || '').trim();
  const fb = document.getElementById('contact-feedback');
  if (fb) {
    fb.textContent = `Thank you, ${name || 'Client'}. Our London bullion & minerals desk has logged your inquiry.`;
    fb.classList.remove('hidden');
  }
  event.target.reset();
}

const yearEl = document.getElementById('footer-year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

Object.assign(window, {
  toggleMobileMenu,
  closeMobileMenu,
  openAuthModal,
  closeAuthModal,
  switchAuthTab,
  toggleSignupCompany,
  handleLoginSubmit,
  handleSignupSubmit,
  openDemoClientPortal,
  enterClientPortal,
  returnToPublicSite,
  logoutClient,
  switchPortalTab,
  openAdminGateModal,
  closeAdminGateModal,
  handleAdminGateSubmit,
  setOverviewCurrency,
  switchPaymentRegion,
  handlePaymentSubmit,
  simulateIncomingRealtimePayment,
  handleClientAllocateOrDeposit,
  approveAdminPayment,
  handleAdminAllocateSubmit,
  openDocPreview,
  closeDocPreview,
  handleMessageSubmit,
  handleSettingsSubmit,
  toggleFaq,
  handleContactSubmit
});