import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Bell, CheckCircle2, ChevronRight,
  Home, Menu, MessageCircle, Navigation, Phone, PhoneCall, PhoneOff,
  Plus, Search, Send, Settings, ShieldCheck, Star, Truck, UserRound, Wrench,
  X, CarFront, CalendarDays, ClipboardList, Heart, LogOut,
  CircleHelp, CreditCard, Mic, Volume2, Lock, Unlock, Users, BarChart3,
  Eye, EyeOff, Share2, Trash2, KeyRound, Moon, Sun, AlertCircle, MapPin
} from 'lucide-react';
import InteractiveMap from './components/InteractiveMap.jsx';
import imgSuiviAlger from './assets/images/suivi-alger-centre.webp';
import {
  DEPANNAGE_PROVIDERS,
  MECHANIC_PROVIDERS,
  ALL_PROVIDERS,
  INITIAL_MESSAGES,
  INITIAL_WORKER_REQUESTS,
  INITIAL_EMPLOYEES,
  DEFAULT_USER_AVATAR,
  DEFAULT_ADMIN_AVATAR
} from './data/mockData.js';
import logoAsset from './assets/images/logo-depanne-go-t.webp';
import { PORTRAITS, SCENES } from './data/photos.js';
import { ALGIERS_PLACES } from './data/algiersPlaces.js';
import LocationPicker from './components/LocationPicker.jsx';


// La liste publique des dépanneurs est limitée à la wilaya d'Alger.
// Rouiba est incluse (commune de la wilaya d'Alger), Boumerdès est exclue.
const isAlgiersProvider = (provider) => {
  const location = `${provider.city || ''} ${provider.address || ''}`.toLowerCase();
  if (/boumerd[eè]s/.test(location)) return false;
  return /alger|rouiba|r[eé]gha[iï]a|dar el be[iï]da|bab ezzouar|hydra|kouba|bordj el kiffan|el harrach/.test(location);
};

const etaToSeconds = (eta = '') => {
  const minutes = Number.parseInt(String(eta), 10);
  return Number.isFinite(minutes) ? minutes * 60 : Number.POSITIVE_INFINITY;
};

function Logo() {
  return <img className="brand-logo" src={logoAsset} alt="Dépanne Go" />;
}

function Avatar({ src, initials = 'ZN', large = false, xl = false }) {
  const sizeClass = xl ? 'avatar-xl' : large ? 'avatar-lg' : '';
  const [failed, setFailed] = useState(false);
  const real = PORTRAITS.get(src);
  if (src) {
    return (
      <div className={`avatar ${sizeClass}`}>
        <img
          src={real && !failed ? real : src}
          alt={initials}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  return <div className={`avatar ${sizeClass}`}>{initials}</div>;
}

function Photo({ src, alt = '', className = '' }) {
  const [state, setState] = useState('loading');
  return (
    <div className={`photo ${className} photo-${state}`}>
      {state !== 'error' && (
        <img src={src} alt={alt} loading="lazy" onLoad={() => setState('ok')} onError={() => setState('error')} />
      )}
    </div>
  );
}

function ThemeSwitch() {
  const isLight = typeof window !== 'undefined' && window.location.pathname.startsWith('/v2');
  return (
    <nav className="theme-switch" aria-label="Choix du thème">
      <a href="/v1" className={!isLight ? 'on' : ''} title="Thème sombre">
        <Moon size={14} /> <span>Sombre</span>
      </a>
      <a href="/v2" className={isLight ? 'on' : ''} title="Thème clair">
        <Sun size={14} /> <span>Clair</span>
      </a>
    </nav>
  );
}

function Primary({ children, onClick, outline = false, red = false, disabled = false, type = 'button' }) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`btn ${outline ? 'btn-outline' : ''} ${red ? 'btn-red' : ''}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Field({ label, placeholder, type = 'text', value, onChange }) {
  const [showPwd, setShowPwd] = useState(false);
  const isPassword = type === 'password';
  return (
    <label className="field">
      <span>{label}</span>
      <div className="field-input-wrap">
        <input
          type={isPassword && showPwd ? 'text' : type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />
        {isPassword && (
          <button
            type="button"
            className="pwd-toggle"
            onClick={() => setShowPwd((v) => !v)}
            aria-label="Afficher ou masquer le mot de passe"
          >
            {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </label>
  );
}

function ProviderCard({ item, onClick, onCall, onChat, isFavorite, onToggleFav }) {
  return (
    <div className="provider-card-wrap">
      <button type="button" className="provider" onClick={onClick}>
        <Avatar src={item.photo} initials={item.initials} />
        <span className="provider-main">
          <b>{item.name}</b>
          <small>{item.job}</small>
          <small className="provider-meta">
            <Star size={11} fill="currentColor" /> {item.rating} · {item.distance} ·{' '}
            <span className={item.available ? 'status-pill-on' : 'status-pill-off'}>
              {item.available ? 'Disponible' : 'En intervention'}
            </span>
          </small>
        </span>
        <span className="eta">{item.eta}</span>
      </button>
      {(onCall || onChat || onToggleFav) && (
        <div className="provider-quick-actions">
          {onChat && (
            <button type="button" className="mini-action-btn" onClick={() => onChat(item)}>
              <MessageCircle size={13} /> Message
            </button>
          )}
          {onCall && (
            <button
              type="button"
              className="mini-action-btn accent"
              onClick={() => onCall(item)}
              disabled={item.available === false}
              title={item.available === false ? 'En intervention : indisponible pour le moment' : undefined}
            >
              <Phone size={13} /> {item.available === false ? 'Indisponible' : 'Appeler'}
            </button>
          )}
          {onToggleFav && (
            <button
              type="button"
              className="mini-action-btn icon-only"
              onClick={() => onToggleFav(item.id)}
              aria-label="Favori"
            >
              <Heart size={13} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function AdminAddPro({ onCreate, onCancel }) {
  const [data, setData] = useState({ name: '', role: 'Dépanneur', phone: '', email: '', commune: 'Alger Centre' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setData((v) => ({ ...v, [k]: e.target.value }));
  return (
    <form
      className="auth-card admin-add-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!data.name.trim() || !data.phone.trim()) {
          setError('Le nom et le téléphone sont obligatoires.');
          return;
        }
        onCreate(data);
      }}
    >
      <div className="role-pills">
        {['Dépanneur', 'Mécanicien'].map((r) => (
          <button
            type="button"
            key={r}
            className={data.role === r ? 'selected' : ''}
            onClick={() => setData((v) => ({ ...v, role: r }))}
          >
            {r}
          </button>
        ))}
      </div>
      <Field label="NOM COMPLET" placeholder="Ex: Karim Haddad" value={data.name} onChange={set('name')} />
      <Field label="TÉLÉPHONE" placeholder="+213 5X XX XX XX XX" value={data.phone} onChange={set('phone')} />
      <Field label="ADRESSE EMAIL" placeholder="karim@depannego.dz" type="email" value={data.email} onChange={set('email')} />
      <label className="field">
        <span>COMMUNE D’INTERVENTION (ALGER)</span>
        <select className="field-select" value={data.commune} onChange={set('commune')}>
          {ALGIERS_PLACES.map((pl) => (
            <option key={pl.name} value={pl.name}>
              {pl.name}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="loc-error">{error}</p>}
      <div className="admin-actions">
        <Primary type="submit">
          Ajouter le {data.role.toLowerCase()} <ArrowRight size={17} />
        </Primary>
        <Primary outline onClick={onCancel}>
          Annuler
        </Primary>
      </div>
    </form>
  );
}

const STORAGE_KEY = 'depannego_final_v3';

export default function App() {
  const saved = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }, []);

  const [screen, setScreen] = useState('splash');
  const [onboard, setOnboard] = useState(0);
  const [role, setRole] = useState(saved.role || 'Conducteur');
  const [menu, setMenu] = useState(false);
  const [serviceMenu, setServiceMenu] = useState(false);
  const [toast, setToast] = useState('');

  const [userProfile, setUserProfile] = useState(
    saved.userProfile || {
      name: 'Utilisateur Dépanne Go',
      email: 'client@depannego.dz',
      phone: '+213 55 50 00 00 00',
      vehicle: 'Renault Clio · 2018 · 00123-118-35',
      avatar: DEFAULT_USER_AVATAR,
      notificationsEnabled: true
    }
  );

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '+213 55 50 00 00 00',
    commune: 'Alger Centre',
    acceptedTerms: true
  });

  const [search, setSearch] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [depanneurRouteMetrics, setDepanneurRouteMetrics] = useState({});
  // Position choisie par le conducteur (barre de recherche) — null = GPS / Alger Centre par défaut
  const [driverLocation, setDriverLocation] = useState(saved.driverLocation || null);
  const driverCenter = driverLocation?.coords || null;
  const driverLabel = driverLocation?.name || '';
  // Professionnels inscrits depuis l'application (inscription ou ajout par l'admin)
  const [customPros, setCustomPros] = useState(saved.customPros || []);
  const allDepanneurs = useMemo(
    () => [...DEPANNAGE_PROVIDERS, ...customPros.filter((p) => p.type === 'depanneur')],
    [customPros]
  );
  const allMechanics = useMemo(
    () => [...MECHANIC_PROVIDERS, ...customPros.filter((p) => p.type === 'mecanicien')],
    [customPros]
  );
  const allProviders = useMemo(() => [...allDepanneurs, ...allMechanics], [allDepanneurs, allMechanics]);
  const [selectedProvider, setSelectedProvider] = useState(DEPANNAGE_PROVIDERS.find((p) => p.id === 'dep-2') || DEPANNAGE_PROVIDERS[0]);
  const [favorites, setFavorites] = useState(saved.favorites || ['dep-1', 'mec-1']);

  const [problem, setProblem] = useState('Batterie');
  const [vehicleInput, setVehicleInput] = useState('Renault Clio · 2018 · 00123-118-35');
  const [issueDescription, setIssueDescription] = useState(
    'La voiture ne démarre plus, le tableau de bord clignote puis s’éteint.'
  );
  const [trackingStep, setTrackingStep] = useState(2);
  const [activeRequestId, setActiveRequestId] = useState('#DG-0142');
  const [liveCountdownSec, setLiveCountdownSec] = useState(342); // 05:42 MIN
  const [historyList, setHistoryList] = useState(
    saved.historyList || [
      { id: 'DG-0142', title: 'Dépannage batterie · Renault Clio', date: '03 décembre 2026', status: 'En cours', price: '1 500 DA' },
      { id: 'DG-0139', title: 'Pneu crevé · Peugeot 208', date: '28 novembre 2026', status: 'Terminée', price: '1 200 DA' },
      { id: 'DG-0134', title: 'Diagnostic moteur · Dacia Logan', date: '19 novembre 2026', status: 'Terminée', price: '1 800 DA' }
    ]
  );

  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [callMuted, setCallMuted] = useState(false);
  const [callSpeaker, setCallSpeaker] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [rating, setRating] = useState(4);
  const [reviewComment, setReviewComment] = useState(
    'Intervention rapide et diagnostic clair, le mécanicien m’a bien conseillé.'
  );

  const [workerRequests, setWorkerRequests] = useState(saved.workerRequests || INITIAL_WORKER_REQUESTS);
  const [workerOnline, setWorkerOnline] = useState(true);

  const [employees, setEmployees] = useState(saved.employees || INITIAL_EMPLOYEES);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('emp-5');
  const [adminConfirm, setAdminConfirm] = useState(false);
  const [weekLocked, setWeekLocked] = useState(false);
  const [adminProfile, setAdminProfile] = useState(
    saved.adminProfile || {
      name: 'Administrateur Général',
      email: 'admin@depannego.dz',
      phone: '+213 21 00 00 00'
    }
  );

  const mechanicAllowsRequest = useMemo(() => {
    const idx = MECHANIC_PROVIDERS.findIndex((m) => m.id === selectedProvider?.id);
    return idx === -1 ? true : idx < 2;
  }, [selectedProvider]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmployeeId) || employees[0],
    [employees, selectedEmployeeId]
  );

  const firstName = useMemo(() => {
    const clean = (userProfile.name || '').trim();
    if (!clean) return 'Utilisateur';
    return clean.split(/\s+/)[0];
  }, [userProfile.name]);

  const userInitials = useMemo(() => {
    const parts = (userProfile.name || 'DG').trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (parts[0] || 'DG').slice(0, 2).toUpperCase();
  }, [userProfile.name]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          role,
          userProfile,
          favorites,
          historyList,
          messages,
          workerRequests,
          employees,
          adminProfile,
          driverLocation,
          customPros
        })
      );
    } catch {
      // ignore storage quota
    }
  }, [role, userProfile, favorites, historyList, messages, workerRequests, employees, adminProfile, driverLocation, customPros]);

  useEffect(() => {
    if (screen === 'splash') {
      const t = setTimeout(() => setScreen('onboarding'), 1600);
      return () => clearTimeout(t);
    }
  }, [screen]);

  useEffect(() => {
    if (screen !== 'provider-call') {
      setCallSeconds(0);
      return;
    }
    const timer = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [screen]);

  useEffect(() => {
    if (screen !== 'depanneur-live-tracking') return;
    const timer = setInterval(() => {
      setLiveCountdownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [screen]);

  const notify = (msg) => {
    setToast(msg);
    window.clearTimeout(window.__dgToast);
    window.__dgToast = window.setTimeout(() => setToast(''), 2600);
  };

  const [navHistory, setNavHistory] = useState([]);

  const go = (target) => {
    setNavHistory((prev) => (screen && screen !== target ? [...prev, screen] : prev));
    setScreen(target);
    setMenu(false);
  };

  const goBack = (fallback = 'home') => {
    setNavHistory((prev) => {
      if (prev.length === 0) {
        setScreen(fallback);
        return [];
      }
      const copy = [...prev];
      const last = copy.pop();
      setScreen(last || fallback);
      return copy;
    });
    setMenu(false);
  };

  const updateForm = (key) => (e) => setForm((v) => ({ ...v, [key]: e.target.value }));

  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const exists = prev.includes(id);
      notify(exists ? 'Retiré des favoris' : 'Ajouté aux favoris');
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  // Calcule les vraies durées routières depuis la position GPS du conducteur.
  // En cas de refus GPS ou d'indisponibilité du service de routage, les ETA de
  // démonstration restent affichés, mais le tri reste cohérent avec ces ETA.
  useEffect(() => {
    let cancelled = false;

    const computeFrom = async (origin) => {
      const providersInAlgiers = allDepanneurs.filter(isAlgiersProvider);
      const entries = await Promise.all(
        providersInAlgiers.map(async (provider) => {
          if (!provider.coords) return null;
          try {
            const [fromLat, fromLng] = origin;
            const [toLat, toLng] = provider.coords;
            const response = await fetch(
              `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=false`
            );
            if (!response.ok) throw new Error('Routing indisponible');
            const data = await response.json();
            const route = data.routes?.[0];
            if (!route) return null;
            return [provider.id, {
              durationSeconds: route.duration,
              distanceMeters: route.distance
            }];
          } catch {
            return null;
          }
        })
      );
      if (!cancelled) {
        setDepanneurRouteMetrics(Object.fromEntries(entries.filter(Boolean)));
      }
    };

    if (driverCenter) {
      // Position choisie dans la barre de recherche : elle a priorité sur le GPS
      computeFrom(driverCenter);
    } else if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => computeFrom([position.coords.latitude, position.coords.longitude]),
        () => {
          // GPS refusé : conservation des temps de démonstration.
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
      );
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverLocation, allDepanneurs]);

  const filteredDepanneurs = useMemo(() => {
    return allDepanneurs
      .filter(isAlgiersProvider)
      .map((provider) => {
        const route = depanneurRouteMetrics[provider.id];
        return route
          ? {
              ...provider,
              eta: `${Math.max(1, Math.ceil(route.durationSeconds / 60))} min`,
              distance: `${(route.distanceMeters / 1000).toFixed(1).replace('.', ',')} km`,
              routeDurationSeconds: route.durationSeconds
            }
          : { ...provider, routeDurationSeconds: etaToSeconds(provider.eta) };
      })
      .filter((provider) => {
        const matchText = `${provider.name} ${provider.job} ${provider.city}`.toLowerCase().includes(search.toLowerCase());
        const matchAvail = onlyAvailable ? provider.available : true;
        return matchText && matchAvail;
      })
      .sort((a, b) => a.routeDurationSeconds - b.routeDurationSeconds);
  }, [search, onlyAvailable, depanneurRouteMetrics, allDepanneurs]);

  const filteredMechanics = useMemo(
    () =>
      allMechanics.filter((p) => {
        const matchText = `${p.name} ${p.job} ${p.city}`.toLowerCase().includes(search.toLowerCase());
        const matchAvail = onlyAvailable ? p.available : true;
        return matchText && matchAvail;
      }),
    [search, onlyAvailable, allMechanics]
  );

  // Crée un dépanneur / mécanicien visible côté conducteur (liste + carte) et côté admin (employés).
  // Sans serveur, il est enregistré dans le navigateur (localStorage).
  const createPro = ({ name, roleLabel, phone, email, commune }) => {
    const isMeca = roleLabel === 'Mécanicien';
    const place = ALGIERS_PLACES.find((pl) => pl.name === commune) || ALGIERS_PLACES[0];
    const id = `pro-${Date.now()}`;
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
    const cleanPhone = (phone || '').replace(/\s+/g, '');
    const provider = {
      id,
      type: isMeca ? 'mecanicien' : 'depanneur',
      name: name.trim(),
      job: isMeca ? 'Mécanicien · Nouveau sur Dépanne Go' : 'Dépanneur · Nouveau sur Dépanne Go',
      vehicle: isMeca ? 'Atelier mobile' : 'Dépanneuse plateau',
      license: isMeca ? 'CERTIF: en cours' : 'LICENSE: en cours',
      city: `${place.name}, Alger`,
      address: `${place.name}, Alger`,
      distance: '—',
      eta: '15 min',
      rating: '5.0',
      reviewsCount: 0,
      price: isMeca ? '1 200 DA' : '1 500 DA',
      phone: cleanPhone || '+213000000000',
      phoneDisplay: phone || 'Non renseigné',
      available: true,
      initials: initials || 'DG',
      photo: null,
      // léger décalage pour ne pas superposer deux pros de la même commune
      coords: [place.coords[0] + (Math.random() - 0.5) * 0.008, place.coords[1] + (Math.random() - 0.5) * 0.008],
      services: isMeca
        ? ['Diagnostic', 'Batterie', 'Réparation sur place']
        : ['Remorquage', 'Dépannage batterie', 'Assistance 24h/24'],
      bio: `Professionnel inscrit sur Dépanne Go, basé à ${place.name}.`,
      isNew: true
    };
    setCustomPros((list) => [...list, provider]);
    setEmployees((list) => [
      ...list,
      {
        id: `emp-${id}`,
        providerId: id,
        name: provider.name,
        role: roleLabel,
        email: email || '',
        phone: phone || '',
        photo: null,
        initials: provider.initials,
        status: 'Actif',
        weeklyHours: '0 hrs',
        annualHours: '0 hrs',
        rating: '5.0',
        interventions: 0,
        schedule: []
      }
    ]);
    return provider;
  };

  const navigateByRole = (targetRole) => {
    if (targetRole === 'Administrateur') {
      go('admin-dashboard');
    } else if (targetRole === 'Dépanneur' || targetRole === 'Mécanicien') {
      go('worker-home');
    } else {
      go('home');
    }
  };

  const handleLogin = (e) => {
    if (e) e.preventDefault();
    const detectedRole = form.email.toLowerCase().includes('admin') ? 'Administrateur' : role;
    setRole(detectedRole);

    if (form.email.trim()) {
      const rawPrefix = form.email.trim().split('@')[0].replace(/[._-]+/g, ' ');
      const formattedName = rawPrefix
        .split(' ')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      if (formattedName) {
        setUserProfile((prev) => ({
          ...prev,
          name: formattedName,
          email: form.email.trim()
        }));
      }
    }

    navigateByRole(detectedRole);
    notify(`Bienvenue sur Dépanne Go (${detectedRole})`);
  };

  // Connexion Google / Apple : on garde l'espace choisi (Conducteur par défaut),
  // sans deviner le rôle à partir de l'e-mail tapé dans le formulaire.
  const handleSocialLogin = (provider) => {
    // L'espace administrateur ne s'ouvre jamais via Google / Apple
    const target = role === 'Administrateur' ? 'Conducteur' : role;
    setRole(target);
    navigateByRole(target);
    notify(`Connecté avec ${provider} · espace ${target}`);
  };

  const handleSignup = (e) => {
    if (e) e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      notify('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    const cleanFullName = form.name.trim();
    if (role === 'Dépanneur' || role === 'Mécanicien') {
      createPro({
        name: cleanFullName,
        roleLabel: role,
        phone: form.phone.trim(),
        email: form.email.trim(),
        commune: form.commune || ALGIERS_PLACES[0].name
      });
    }
    setUserProfile((prev) => ({
      ...prev,
      name: cleanFullName,
      email: form.email.trim(),
      phone: form.phone.trim() || prev.phone
    }));
    navigateByRole(role);
    notify(`Bienvenue ${cleanFullName} ! Compte ${role} créé.`);
  };

  const handleDepanneurDirectIntervention = () => {
    const newId = `DG-0${Math.floor(143 + Math.random() * 800)}`;
    setActiveRequestId(`#${newId}`);
    setLiveCountdownSec(342); // 05:42 MIN comme sur la capture

    const newHist = {
      id: newId,
      title: `Dépannage & Remorquage · ${selectedProvider.name}`,
      date: '03 décembre 2026',
      status: 'En cours',
      price: selectedProvider.price
    };
    setHistoryList((prev) => [newHist, ...prev]);

    setWorkerRequests((prev) => [
      {
        id: newId,
        clientName: userProfile.name,
        avatar: userProfile.avatar,
        initials: userInitials,
        vehicle: userProfile.vehicle,
        issue: 'Demande de dépannage immédiat (Live Tracking)',
        location: driverLabel || 'Alger Centre (position par défaut)',
        coords: driverCenter || [36.7538, 3.0588],
        price: selectedProvider.price,
        status: 'accepted',
        time: 'À l’instant'
      },
      ...prev
    ]);

    go('depanneur-live-tracking');
    notify(`Suivi en direct activé avec ${selectedProvider.name}`);
  };

  const handleSendRequest = () => {
    const newId = `DG-0${Math.floor(143 + Math.random() * 800)}`;
    setActiveRequestId(`#${newId}`);
    setTrackingStep(2);

    const newHist = {
      id: newId,
      title: `${problem} · ${vehicleInput.split('·')[0].trim()}`,
      date: '03 décembre 2026',
      status: 'En cours',
      price: selectedProvider.price
    };
    setHistoryList((prev) => [newHist, ...prev]);

    setWorkerRequests((prev) => [
      {
        id: newId,
        clientName: userProfile.name,
        avatar: userProfile.avatar,
        initials: userInitials,
        vehicle: vehicleInput,
        issue: `${problem} — ${issueDescription}`,
        location: driverLabel || 'Alger Centre (position par défaut)',
        coords: driverCenter || [36.7538, 3.0588],
        price: selectedProvider.price,
        status: 'pending',
        time: 'À l’instant'
      },
      ...prev
    ]);

    go('request-confirm');
    notify('Demande d’intervention envoyée !');
  };

  const sendMessage = () => {
    const value = draft.trim();
    if (!value) return;
    const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    setMessages((m) => [...m, { id: Date.now(), from: 'me', text: value, time: now }]);
    setDraft('');
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        {
          id: Date.now() + 1,
          from: 'them',
          text: `Bien reçu (${selectedProvider.name}). Je suis en route vers votre position GPS.`,
          time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }, 800);
  };

  const formatDuration = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const navItems = useMemo(() => {
    if (role === 'Administrateur') {
      return [
        { id: 'admin-dashboard', label: 'Tableau de bord', icon: BarChart3 },
        { id: 'admin-employees', label: 'Employés', icon: Users },
        { id: 'admin-search', label: 'Recherche', icon: Search },
        { id: 'admin-history', label: 'Historique', icon: ClipboardList },
        { id: 'admin-profile', label: 'Profil Admin', icon: Settings }
      ];
    }
    if (role === 'Dépanneur' || role === 'Mécanicien') {
      return [
        { id: 'worker-home', label: 'Accueil Pro', icon: Home },
        { id: 'worker-requests', label: 'Demandes', icon: ClipboardList },
        { id: 'worker-history', label: 'Historique', icon: CalendarDays },
        { id: 'worker-profile', label: 'Profil Pro', icon: UserRound }
      ];
    }
    return [
      { id: 'home', label: 'Accueil', icon: Home },
      { id: 'providers', label: 'Dépanneurs', icon: Truck },
      { id: 'mechanics', label: 'Mécaniciens', icon: Wrench },
      { id: 'gps-map-only', label: 'Suivi GPS', icon: Navigation },
      { id: 'favorites', label: 'Favoris', icon: Heart },
      { id: 'profile', label: 'Profil', icon: UserRound }
    ];
  }, [role]);

  // Carte de l'espace pro : sa propre position + les clients qui ont envoyé une demande
  const workerMapPoints = useMemo(() => {
    const isMeca = role === 'Mécanicien';
    const me = isMeca ? MECHANIC_PROVIDERS[0] : (DEPANNAGE_PROVIDERS.find(isAlgiersProvider) || DEPANNAGE_PROVIDERS[0]);
    const self = me && {
      ...me,
      // position de démo propre à chaque métier (le dépanneur et le mécanicien ne sont pas au même endroit)
      coords: isMeca ? [36.7525, 3.042] : [36.7215, 3.183],
      id: `self-${me.id}`,
      kind: isMeca ? 'meca' : 'dep',
      isSelf: true,
      name: `Vous · ${me.name}`,
      popupLines: [isMeca ? 'Mécanicien · Alger Centre' : 'Dépanneur · Bab Ezzouar', workerOnline ? 'En ligne · prêt à intervenir' : 'Hors ligne']
    };
    const clients = workerRequests
      .filter((r) => r.status !== 'refused' && r.coords)
      .map((r) => ({
        id: `client-${r.id}`,
        kind: 'client',
        coords: r.coords,
        photo: r.avatar,
        name: r.clientName,
        popupLines: [`${r.issue} · ${r.location}`, `${r.price} · ${r.time}`]
      }));
    return self ? [self, ...clients] : clients;
  }, [role, workerRequests, workerOnline]);

  const isAuthOrIntro = ['splash', 'onboarding', 'login', 'signup'].includes(screen);

  const renderHeader = (title, backTarget = null) => (
    <header className="app-header">
      {backTarget ? (
        <button
          type="button"
          className="back"
          onClick={() => goBack(backTarget)}
          aria-label="Retour"
        >
          <ArrowLeft size={19} />
        </button>
      ) : (
        <button type="button" className="back mobile-only" onClick={() => setMenu(true)} aria-label="Menu">
          <Menu size={20} />
        </button>
      )}
      <div className="header-brand-mobile">
        <Logo />
      </div>
      {title && <span className="header-title">{title}</span>}
      <div className="header-right-actions">
        <ThemeSwitch />
        <span className="role-badge-chip">{role}</span>
        <button
          type="button"
          className="header-bell"
          onClick={() => go('notifications')}
          aria-label="Notifications"
        >
          <Bell size={18} />
          <i />
        </button>
      </div>
    </header>
  );

  let body = null;

  // PAGE 1 : SPLASH SCREEN
  if (screen === 'splash') {
    body = (
      <div className="splash">
        <div className="splash-mark">
          <CarFront size={34} />
        </div>
        <h1 className="splash-word">
          Dépanne <span>Go</span>
        </h1>
        <p>INTELLIGENCE ROUTIÈRE HAUT DE GAMME</p>
        <div className="loading-line">
          <i />
        </div>
        <small>SYNCHRONISATION DE LA NAVIGATION PAR SATELLITE</small>
      </div>
    );
  }

  // PAGES 2 & 3 : ONBOARDING (3 ÉTAPES)
  else if (screen === 'onboarding') {
    const slides = [
      {
        step: 'STEP 1 OF 3',
        eyebrow: 'NEON NAVIGATOR V2.0',
        title: 'Assistance routière immédiate',
        desc: 'Localisez en quelques secondes un dépanneur ou un mécanicien agréé autour de votre position.',
        mode: 'rescue'
      },
      {
        step: 'STEP 2 OF 3',
        eyebrow: 'VERIFIED TECH · INSURED PROFESSIONALS',
        title: 'Professionnels de confiance',
        desc: 'Entrez en contact avec des mécaniciens et des services de dépannage vérifiés près de chez vous.',
        mode: 'mechanic'
      },
      {
        step: 'STEP 3 OF 3',
        eyebrow: 'GPS LIVE TRACKING · ALGER CENTRE',
        title: 'Suivi en temps réel',
        desc: 'Suivez la localisation de votre prestataire et son heure d’arrivée en temps réel, avec une précision GPS.',
        mode: 'map'
      }
    ];
    const currentSlide = slides[onboard];

    body = (
      <div className="onboarding">
        <div className="onboard-top">
          <Logo />
          <span className="step-badge">{currentSlide.step}</span>
          <div className="onboard-top-right">
            <ThemeSwitch />
            <button type="button" className="skip" onClick={() => go('login')}>
              SKIP
            </button>
          </div>
        </div>

        <div className="onboard-grid">
          <div className={`onboard-art ${currentSlide.mode === 'map' ? 'map' : ''}`}>
            {currentSlide.mode === 'map' ? (
              <img
                  className="onboard-map-img"
                  src={SCENES.gpsPhone}
                  alt="Suivi en temps réel sur smartphone"
                  onError={(e) => {
                    // sans Internet : on affiche la carte d'Alger enregistrée dans le projet
                    if (!e.currentTarget.dataset.fallback) {
                      e.currentTarget.dataset.fallback = '1';
                      e.currentTarget.src = imgSuiviAlger;
                    }
                  }}
                />
            ) : (
              <div className="mechanic-illustration has-photo">
                {currentSlide.mode === 'rescue' ? (
  <video
    className="onboard-photo onboard-video"
    src="https://assets.mixkit.co/videos/47968/47968-720.mp4"
    autoPlay
    muted
    loop
    playsInline
  />
) : (
  <Photo
    key={currentSlide.mode}
    className="onboard-photo"
    src={SCENES.workshop}
    alt=""
  />
)}
                <div className="glow-orb" />
                <span className="verified">
                  <ShieldCheck size={13} /> VERIFIED TECH
                </span>
                <div className="hud-icons-cluster">
                  <Wrench size={46} />
                  <CarFront size={96} />
                  <Truck size={46} />
                </div>
                <span className="art-caption">
                  <ShieldCheck size={13} /> INSURED PROFESSIONALS
                </span>
              </div>
            )}
          </div>

          <div className="onboard-copy">
            <span className="eyebrow">{currentSlide.eyebrow}</span>
            <h1>{currentSlide.title}</h1>
            <p>{currentSlide.desc}</p>
            <div className="dots">
              {[0, 1, 2].map((idx) => (
                <i key={idx} className={onboard === idx ? 'dot-current' : ''} />
              ))}
            </div>
            <Primary onClick={() => (onboard < 2 ? setOnboard(onboard + 1) : go('login'))}>
              {onboard < 2 ? 'Suivant' : 'Commencer'} <ArrowRight size={17} />
            </Primary>
            {onboard > 0 && (
              <button type="button" className="skip" onClick={() => setOnboard(onboard - 1)}>
                ← Étape précédente
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // PAGE 4 : CONNEXION
  else if (screen === 'login') {
    body = (
      <div className="auth-wrapper">
        {renderHeader('Connexion', 'onboarding')}
        <div className="page auth-page">
          <div className="auth-side">
            <Photo className="auth-side-photo" src={SCENES.towLogin} />
            <div className="auth-side-copy">
              <b>Assistance routière 24h/24</b>
              <span>Dépanneurs et mécaniciens vérifiés, suivis en temps réel sur la carte.</span>
            </div>
          </div>
          <div className="auth-card">
            <div className="eyebrow">SYSTEM READY · V4.0.2 STABLE</div>
            <h1>Bienvenue</h1>
            <p className="muted">Accédez à votre assistant routier selon votre profil.</p>

            <div className="role-selector-block">
              <span className="field-label-small">SÉLECTIONNEZ VOTRE ESPACE</span>
              <div className="role-pills four-roles">
                {['Conducteur', 'Dépanneur', 'Mécanicien', 'Administrateur'].map((r) => (
                  <button
                    type="button"
                    key={r}
                    className={role === r ? 'selected' : ''}
                    onClick={() => setRole(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleLogin}>
              <Field
                label="ADRESSE EMAIL"
                placeholder="name@luxury-auto.com"
                type="email"
                value={form.email}
                onChange={updateForm('email')}
              />
              <Field
                label="MOT DE PASSE"
                placeholder="••••••••"
                type="password"
                value={form.password}
                onChange={updateForm('password')}
              />
              <button
                type="button"
                className="text-link right"
                onClick={() => notify('Un lien de réinitialisation a été envoyé sur votre email.')}
              >
                OUBLIÉ ?
              </button>
              <Primary type="submit">
                Connecter ({role}) <ArrowRight size={17} />
              </Primary>
            </form>

            <p className="center muted auth-signup-line">
              Vous découvrez Dépanne Go ?{' '}
              <button type="button" className="text-link" onClick={() => go('signup')}>
                Créer un compte
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // PAGE 5 : INSCRIPTION
  else if (screen === 'signup') {
    body = (
      <div className="auth-wrapper">
        {renderHeader('Inscription', 'login')}
        <div className="page auth-page">
          <div className="auth-side">
            <Photo className="auth-side-photo" src={SCENES.towLogin} />
            <div className="auth-side-copy">
              <b>Assistance routière 24h/24</b>
              <span>Dépanneurs et mécaniciens vérifiés, suivis en temps réel sur la carte.</span>
            </div>
          </div>
          <div className="auth-card">
            <div className="eyebrow">NOUVEAU COMPTE</div>
            <h1>Créer un compte</h1>
            <p className="muted">Choisissez votre rôle et complétez vos informations.</p>

            <div className="role-pills four-roles">
              {['Conducteur', 'Dépanneur', 'Mécanicien', 'Administrateur'].map((r) => (
                <button
                  type="button"
                  key={r}
                  className={role === r ? 'selected' : ''}
                  onClick={() => setRole(r)}
                >
                  {r}
                </button>
              ))}
            </div>

            <form onSubmit={handleSignup}>
              <Field
                label="NOM COMPLET"
                placeholder="Ex: Ahmad Benali"
                value={form.name}
                onChange={updateForm('name')}
              />
              <Field
                label="NUMÉRO DE TÉLÉPHONE"
                placeholder="+213 55 50 00 00 00"
                value={form.phone}
                onChange={updateForm('phone')}
              />
              <Field
                label="ADRESSE EMAIL"
                placeholder="ahmad@example.com"
                type="email"
                value={form.email}
                onChange={updateForm('email')}
              />
              <Field
                label="MOT DE PASSE"
                placeholder="••••••••••••"
                type="password"
                value={form.password}
                onChange={updateForm('password')}
              />
              {(role === 'Dépanneur' || role === 'Mécanicien') && (
                <label className="field">
                  <span>COMMUNE D’INTERVENTION (ALGER)</span>
                  <select className="field-select" value={form.commune} onChange={updateForm('commune')}>
                    {ALGIERS_PLACES.map((pl) => (
                      <option key={pl.name} value={pl.name}>
                        {pl.name}
                      </option>
                    ))}
                  </select>
                  <small className="field-hint">
                    Votre profil apparaîtra dans la liste des {role === 'Mécanicien' ? 'mécaniciens' : 'dépanneurs'} et sur la carte.
                  </small>
                </label>
              )}
              <label className="terms-check">
                <input
                  type="checkbox"
                  checked={form.acceptedTerms}
                  onChange={(e) => setForm((v) => ({ ...v, acceptedTerms: e.target.checked }))}
                />
                <span>J'accepte les conditions d'utilisation et la politique de confidentialité.</span>
              </label>
              <Primary type="submit">
                Créer le compte <ArrowRight size={17} />
              </Primary>
            </form>

            <p className="center muted">
              Déjà inscrit ?{' '}
              <button type="button" className="text-link" onClick={() => go('login')}>
                Se connecter
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PAGE 6 : ACCUEIL CONDUCTEUR (FIDÈLE AU PDF : SANS BANNIÈRE URGENCE NI LISTE DÉPANNEURS)
  // =========================================================================
  else if (screen === 'home') {
    body = (
      <>
        {renderHeader('Accueil')}
        <div className="page home-page">
          <div className="home-greeting">
            <div>
              <span className="eyebrow">SYSTÈME ONLINE · SUIVI EN DIRECT ACTIF</span>
              <h1>
                Salut, {firstName} <span>✦</span>
              </h1>
              <p className="muted">Quel service voulez-vous aujourd’hui ?</p>
            </div>
            <button type="button" className="avatar-btn" onClick={() => go('profile')}>
              <Avatar src={userProfile.avatar} initials={userInitials} />
            </button>
          </div>

          <div className="home-search-wrap">
            <button
              type="button"
              className={`home-search ${serviceMenu ? 'is-open' : ''}`}
              onClick={() => setServiceMenu((v) => !v)}
              aria-expanded={serviceMenu}
            >
              <Search size={17} />
              <span>Quel service voulez-vous ?</span>
              <ChevronRight size={17} className="home-search-chevron" />
            </button>
            {serviceMenu && (
              <>
                <div className="service-menu-backdrop" onClick={() => setServiceMenu(false)} />
                <div className="service-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setServiceMenu(false);
                      go('providers');
                    }}
                  >
                    <span className="service-menu-icon"><Truck size={18} /></span>
                    <span className="service-menu-text">
                      <b>Dépanneur</b>
                      <small>Remorquage & dépannage rapide</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setServiceMenu(false);
                      go('mechanics');
                    }}
                  >
                    <span className="service-menu-icon meca"><Wrench size={18} /></span>
                    <span className="service-menu-text">
                      <b>Mécanicien</b>
                      <small>Diagnostic & réparation sur place</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="home-middle-services">
            <div className="section-heading center-heading">
              <h2>Services</h2>
            </div>
            <div className="service-grid service-grid-centered home-services-green">
              <button type="button" className="service-card-green" onClick={() => go('providers')}>
                <Photo className="service-photo" src={SCENES.towTruck} />
                <span className="service-icon">
                  <Truck size={22} />
                </span>
                <b className="service-title-green">DÉPANNEUR</b>
                <small>Remorquage & dépannage rapide</small>
              </button>
              <button type="button" className="service-card-green" onClick={() => go('mechanics')}>
                <Photo className="service-photo" src={SCENES.mechanic} />
                <span className="service-icon">
                  <Wrench size={22} />
                </span>
                <b className="service-title-green">MÉCANICIEN</b>
                <small>Diagnostic & réparation sur place</small>
              </button>
            </div>
          </div>

          <div className="home-bottom-map">
            <div className="section-heading">
              <h2>Carte GPS en temps réel</h2>
              <button type="button" className="text-link" onClick={() => go('gps-map-only')}>
                Plein écran
              </button>
            </div>
            {/* Accueil : uniquement la position du conducteur, choisie dans la barre de recherche */}
            <LocationPicker value={driverLocation} onChange={setDriverLocation} />
            <InteractiveMap userOnly customCenter={driverCenter} customLabel={driverLabel} />
          </div>
        </div>
      </>
    );
  }

  // =========================================================================
  // BARRE LATÉRALE : SUIVI GPS EN TEMPS RÉEL (UNIQUEMENT LA CARTE GÉOGRAPHIQUE)
  // =========================================================================
  else if (screen === 'gps-map-only') {
    body = (
      <>
        {renderHeader('Suivi GPS en temps réel', 'home')}
        <div className="page">
          <div className="section-heading" style={{ marginTop: 0 }}>
            <h1>Suivi GPS en temps réel</h1>
          </div>
          <LocationPicker value={driverLocation} onChange={setDriverLocation} />
          <div className="gps-only-container">
            <InteractiveMap
              customCenter={driverCenter} customLabel={driverLabel}
              tall
              providers={allProviders.filter((p) => p.type !== 'depanneur' || isAlgiersProvider(p))}
              selectedProvider={selectedProvider}
              showRoute
              onSelectProvider={(p) => {
                setSelectedProvider(p);
                go('provider-detail');
              }}
            />
          </div>
        </div>
      </>
    );
  }

  // PAGE 7 : LISTE DES DÉPANNEURS
  else if (screen === 'providers') {
    body = (
      <>
        {renderHeader('Dépannage Service', 'home')}
        <div className="page">
          <div className="eyebrow">NEON NAVIGATOR · PREMIUM ROADSIDE HUD</div>
          <h1>Dépanneurs disponibles</h1>

          <div className="filter-bar-row">
            <div className="search-input">
              <Search size={17} />
              <input
                placeholder="Rechercher Zineddine, Fares, ville..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className={`filter-btn ${onlyAvailable ? 'filter-active' : ''}`}
              onClick={() => setOnlyAvailable((v) => !v)}
            >
              <Settings size={15} /> {onlyAvailable ? 'Disponibles uniquement' : 'Tout voir'}
            </button>
          </div>

          <div className="desktop-two-col">
            <div>
              <div className="section-heading">
                <h2>{filteredDepanneurs.length} dépanneurs à proximité</h2>
              </div>
              {filteredDepanneurs.map((p) => (
                <ProviderCard
                  key={p.id}
                  item={p}
                  isFavorite={favorites.includes(p.id)}
                  onToggleFav={toggleFavorite}
                  onClick={() => {
                    setSelectedProvider(p);
                    go('provider-detail');
                  }}
                  onCall={(item) => {
                    setSelectedProvider(item);
                    go('provider-call');
                  }}
                />
              ))}
              {filteredDepanneurs.length === 0 && (
                <p className="empty">Aucun dépanneur ne correspond à votre recherche.</p>
              )}
            </div>

            <div>
              <div className="section-heading">
                <h2>Localisation en direct</h2>
              </div>
              <LocationPicker value={driverLocation} onChange={setDriverLocation} />
              <InteractiveMap
                customCenter={driverCenter} customLabel={driverLabel}
                tall
                providers={filteredDepanneurs}
                selectedProvider={selectedProvider}
                onSelectProvider={(p) => {
                  setSelectedProvider(p);
                  go('provider-detail');
                }}
              />
            </div>
          </div>
        </div>
      </>
    );
  }

  // PAGE 8 : PROFIL DÉTAILLÉ DU DÉPANNEUR / MÉCANICIEN
  else if (screen === 'provider-detail') {
    const isDepanneur = selectedProvider.type === 'depanneur';
    const backRoute = isDepanneur ? 'providers' : 'mechanics';

    body = (
      <>
        {renderHeader('Profil du professionnel', backRoute)}
        <div className="page">
          <div className="eyebrow">NEON NAVIGATOR · PREMIUM ROADSIDE HUD</div>

          <div className="desktop-two-col">
            <div>
              <div className="provider-hero-card">
                <Photo
                  className="provider-cover"
                  src={selectedProvider.type === 'depanneur' ? SCENES.towTruck : SCENES.workshop}
                />
                <div className="provider-profile">
                  <Avatar src={selectedProvider.photo} initials={selectedProvider.initials} large />
                  <div>
                    <h2>{selectedProvider.name}</h2>
                    <p>{selectedProvider.job}</p>
                    <span className="license-tag">{selectedProvider.license}</span>
                    <span className="rating">
                      <Star size={13} fill="currentColor" /> {selectedProvider.rating} ({selectedProvider.reviewsCount} avis) · Vérifié
                    </span>
                  </div>
                  <button
                    type="button"
                    className="heart-btn"
                    onClick={() => toggleFavorite(selectedProvider.id)}
                    aria-label="Ajouter aux favoris"
                  >
                    <Heart fill={favorites.includes(selectedProvider.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <p className="provider-bio">{selectedProvider.bio}</p>

                <div className="detail-stats">
                  <div>
                    <b>{selectedProvider.eta}</b>
                    <small>Arrivée estimée</small>
                  </div>
                  <div>
                    <b>{selectedProvider.distance}</b>
                    <small>Distance</small>
                  </div>
                  <div>
                    <b>{selectedProvider.price}</b>
                    <small>Prix total TTC</small>
                  </div>
                </div>

                <h2 className="subheading">Services & équipements</h2>
                <div className="tag-list">
                  {selectedProvider.services.map((srv) => (
                    <span key={srv}>{srv}</span>
                  ))}
                </div>
              </div>

              <div className="action-buttons-stack">
                {selectedProvider.available === false && (
                  <div className="busy-banner">
                    <AlertCircle size={16} />
                    <span>
                      {selectedProvider.name} est déjà en intervention. L’appel et la demande seront de nouveau
                      possibles dès qu’il sera disponible.
                    </span>
                  </div>
                )}
                <Primary onClick={() => go('provider-call')} disabled={selectedProvider.available === false}>
                  <Phone size={17} /> Appeler ({selectedProvider.phoneDisplay})
                </Primary>
                {(isDepanneur || mechanicAllowsRequest) && (
                  <Primary
                    outline
                    disabled={selectedProvider.available === false}
                    onClick={() =>
                      isDepanneur ? handleDepanneurDirectIntervention() : go('request')
                    }
                  >
                    Demander une intervention <ArrowRight size={17} />
                  </Primary>
                )}
                <Primary outline onClick={() => go('chat')}>
                  <MessageCircle size={17} /> Envoyer un message
                </Primary>
              </div>
            </div>

            <div>
              <h2 className="subheading">Position de {selectedProvider.name}</h2>
              <p className="muted">{selectedProvider.address}</p>
              <InteractiveMap tall selectedProvider={selectedProvider} showRoute customCenter={driverCenter} customLabel={driverLabel} />
            </div>
          </div>
        </div>
      </>
    );
  }

  // =========================================================================
  // ÉCRAN D'ARRIVÉE EN DIRECT DU DÉPANNEUR (IDENTIQUE À LA CAPTURE image_652967.png)
  // =========================================================================
  else if (screen === 'depanneur-live-tracking') {
    const progressPercent = Math.max(12, Math.min(100, Math.round((liveCountdownSec / 342) * 72)));
    body = (
      <>
        {renderHeader('Suivi d’intervention', 'provider-detail')}
        <div className="page live-arrival-page">
          <div className="live-arrival-hud">
            <div className="live-pill-badge">
              <span className="pulse-dot" />
              <span>LIVE TRACKING ACTIVE</span>
            </div>

            <div className="live-tracking-map">
              <InteractiveMap tall selectedProvider={selectedProvider} showRoute customCenter={driverCenter} customLabel={driverLabel} />
            </div>

            <div className="glass-eta-card">
              <span className="eta-label">ESTIMATED ARRIVAL</span>
              <div className="eta-timer-row">
                <span className="eta-big-digits">{formatDuration(liveCountdownSec)}</span>
                <span className="eta-unit">MIN</span>
              </div>
              <div className="eta-progress-track">
                <div className="eta-progress-fill" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>

            <div className="glass-driver-card">
              <Avatar src={selectedProvider.photo} initials={selectedProvider.initials} large />
              <div className="glass-driver-info">
                <b>{selectedProvider.name}</b>
                <span className="driver-sub">
                  {selectedProvider.vehicle.split('·')[0].trim()} •{' '}
                  <strong className="green-text">{selectedProvider.rating} ★</strong>
                </span>
                <small className="driver-license">{selectedProvider.license}</small>
              </div>
              <div className="glass-driver-actions">
                <button
                  type="button"
                  className="circle-chat-btn"
                  onClick={() => go('chat')}
                  aria-label="Message"
                >
                  <MessageCircle size={18} />
                </button>
                <button
                  type="button"
                  className="circle-call-btn"
                  onClick={() => go('provider-call')}
                  aria-label="Appeler"
                >
                  <Phone size={18} />
                </button>
              </div>
            </div>

            <Primary
              onClick={() => {
                notify('Intervention confirmée.');
                go('home');
              }}
            >
              OK
            </Primary>

            <button
              type="button"
              className="cancel-assistance-link"
              onClick={() => {
                notify('Demande d’assistance annulée.');
                go('provider-detail');
              }}
            >
              CANCEL ASSISTANCE REQUEST
            </button>
          </div>
        </div>
      </>
    );
  }

  // PAGE 9 : ÉCRAN D'APPEL DU DÉPANNEUR
  else if (screen === 'provider-call') {
    body = (
      <>
        {renderHeader('Appel en cours', 'provider-detail')}
        <div className="page call-page">
          <div className="call-hud-card">
            <div className="live-status">
              <i /> LIGNE DIRECTE SÉCURISÉE <b>{formatDuration(callSeconds)}</b>
            </div>

            <div className="call-avatar-ring">
              <Avatar src={selectedProvider.photo} initials={selectedProvider.initials} xl />
            </div>

            <h1>{selectedProvider.name}</h1>
            <p className="call-subtitle">{selectedProvider.job}</p>
            <span className="license-tag">{selectedProvider.license}</span>
            <p className="call-phone-number">{selectedProvider.phoneDisplay}</p>

            <div className="call-info-strip">
              <div>
                <small>DISTANCE</small>
                <b>{selectedProvider.distance}</b>
              </div>
              <div>
                <small>ETA</small>
                <b>{selectedProvider.eta}</b>
              </div>
              <div>
                <small>TARIF</small>
                <b>{selectedProvider.price}</b>
              </div>
            </div>

            <div className="call-controls">
              <button
                type="button"
                className={`call-ctrl-btn ${callMuted ? 'active' : ''}`}
                onClick={() => {
                  setCallMuted((v) => !v);
                  notify(callMuted ? 'Micro réactivé' : 'Micro coupé');
                }}
              >
                <Mic size={20} />
                <small>Muet</small>
              </button>

              <a
                href={`tel:${selectedProvider.phone}`}
                className="call-dial-btn"
                onClick={() => notify(`Appel téléphonique lancé vers ${selectedProvider.phoneDisplay}`)}
              >
                <PhoneCall size={24} />
                <span>Appeler</span>
              </a>

              <button
                type="button"
                className={`call-ctrl-btn ${callSpeaker ? 'active' : ''}`}
                onClick={() => {
                  setCallSpeaker((v) => !v);
                  notify(callSpeaker ? 'Haut-parleur désactivé' : 'Haut-parleur activé');
                }}
              >
                <Volume2 size={20} />
                <small>Haut-parleur</small>
              </button>
            </div>

            <div className="call-bottom-actions">
              <Primary outline onClick={() => go('chat')}>
                <MessageCircle size={17} /> Basculer vers le chat
              </Primary>
              <Primary red onClick={() => go('provider-detail')}>
                <PhoneOff size={17} /> Raccrocher
              </Primary>
            </div>
          </div>
        </div>
      </>
    );
  }

  // =========================================================================
  // PAGE MÉCANICIEN : 2 PREMIERS AVEC "DEMANDE + CONTACTER", 2 AUTRES "CONTACTER" SEULEMENT
  // =========================================================================
  else if (screen === 'mechanics') {
    body = (
      <>
        <header className="app-header mechanics-header">
          <button
            type="button"
            className="back mechanics-back-btn"
            onClick={() => goBack('home')}
            aria-label="Retour"
          >
            <ArrowLeft size={19} />
          </button>
          <div className="header-brand-mobile">
            <Logo />
          </div>
          <span className="header-title">Mécanicien Service</span>
          <div className="header-right-actions">
            <span className="role-badge-chip">{role}</span>
            <button
              type="button"
              className="header-bell"
              onClick={() => go('notifications')}
              aria-label="Notifications"
            >
              <Bell size={18} />
              <i />
            </button>
          </div>
        </header>
        <div className="page">
          <div className="eyebrow">NEON NAVIGATOR · MÉCANICIEN SERVICES</div>
          <h1>Mécaniciens & Diagnostics à proximité</h1>

          <div className="search-input">
            <Search size={17} />
            <input
              placeholder="Rechercher Rafik diagnostic, Turbo Expert, garage..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="desktop-two-col">
            <div>
              <h2 className="subheading">Carte interactive des mécaniciens</h2>
              <LocationPicker value={driverLocation} onChange={setDriverLocation} />
              <InteractiveMap
                customCenter={driverCenter} customLabel={driverLabel}
                tall
                providers={filteredMechanics}
                selectedProvider={selectedProvider}
                onSelectProvider={(p) => {
                  setSelectedProvider(p);
                  go('provider-detail');
                }}
              />
            </div>

            <div>
              <h2 className="subheading">{filteredMechanics.length} ateliers et mécaniciens mobiles</h2>
              {filteredMechanics.map((m, idx) => {
                const canRequest = idx < 2; // Les 2 premiers ont Demande + Contacter, les 2 autres Contacter seulement
                return (
                  <div className="mechanic-card-box" key={m.id}>
                    <div
                      className="mechanic-card-top"
                      onClick={() => {
                        setSelectedProvider(m);
                        go('provider-detail');
                      }}
                    >
                      <Avatar src={m.photo} initials={m.initials} />
                      <div>
                        <b>{m.name}</b>
                        <small>{m.job}</small>
                        <small className="provider-meta">
                          <Star size={11} fill="currentColor" /> {m.rating} · {m.city} · {m.eta}
                        </small>
                      </div>
                    </div>
                    <div className="mechanic-card-btns">
                      {canRequest && (
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => {
                            setSelectedProvider(m);
                            go('request');
                          }}
                        >
                          Demande
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setSelectedProvider(m);
                          go('chat');
                        }}
                      >
                        Contacter
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </>
    );
  }

  // DEMANDE DE PANNE (MÉCANICIEN)
  else if (screen === 'request') {
    if (selectedProvider?.type === 'mechanic' && !mechanicAllowsRequest) {
      go('mechanics');
      body = null;
    } else {
    body = (
      <>
        {renderHeader('Demande de panne', 'provider-detail')}
        <div className="page request-page">
          <div className="eyebrow">DEMANDE D’INTERVENTION</div>
          <h1>Décrivez votre situation</h1>

          <div className="desktop-two-col">
            <div>
              <div className="selected-pro-banner">
                <div>
                  <small>PRESTATAIRE SÉLECTIONNÉ</small>
                  <b>{selectedProvider.name}</b>
                  <span>{selectedProvider.job}</span>
                </div>
                <button type="button" className="text-link" onClick={() => go('mechanics')}>
                  CHANGER
                </button>
              </div>

              <Field
                label="VÉHICULE"
                placeholder="Renault Clio · 2018 · 00123-118-35"
                value={vehicleInput}
                onChange={(e) => setVehicleInput(e.target.value)}
              />

              <label className="field">
                <span>TYPE DE PROBLÈME</span>
                <div className="problem-list">
                  {['Batterie', 'Moteur', 'Pneu', 'Carburant', 'Autre'].map((x) => (
                    <button
                      type="button"
                      className={problem === x ? 'chosen' : ''}
                      key={x}
                      onClick={() => setProblem(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </label>

              <label className="field">
                <span>DÉCRIVEZ LA SITUATION</span>
                <textarea
                  rows="3"
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Décrivez précisément la panne..."
                />
              </label>
            </div>

            <div>
              <h2 className="subheading">Ma position GPS sera partagée</h2>
              <LocationPicker value={driverLocation} onChange={setDriverLocation} />
              <InteractiveMap tall selectedProvider={selectedProvider} customCenter={driverCenter} customLabel={driverLabel} />
              <Primary onClick={handleSendRequest}>
                Envoyer la demande <ArrowRight size={17} />
              </Primary>
            </div>
          </div>
        </div>
      </>
    );
    }
  }

  // CONFIRMATION DE LA DEMANDE
  else if (screen === 'request-confirm') {
    body = (
      <>
        {renderHeader('Confirmation', 'request')}
        <div className="page">
          <div className="auth-card">
            <div className="success-icon">
              <CheckCircle2 size={36} />
            </div>
            <h1 className="center">Demande envoyée !</h1>
            <p className="muted center">
              Votre demande a été transmise à <b>{selectedProvider.name}</b> avec votre position GPS.
            </p>
            <div className="confirmation-card">
              <div>
                <span>NUMÉRO DE DEMANDE</span>
                <b>{activeRequestId}</b>
              </div>
              <div>
                <span>PRESTATAIRE</span>
                <b>{selectedProvider.name}</b>
              </div>
              <div>
                <span>TYPE DE PANNE</span>
                <b>{problem}</b>
              </div>
              <div>
                <span>VÉHICULE</span>
                <b>{vehicleInput}</b>
              </div>
              <div>
                <span>STATUT</span>
                <b className="green-text">Synchronisée · En route ({selectedProvider.eta})</b>
              </div>
            </div>
            <Primary onClick={() => go('tracking')}>
              Suivre ma demande <ArrowRight size={17} />
            </Primary>
            <Primary
              outline
              onClick={() => {
                notify('Demande confirmée.');
                go('home');
              }}
            >
              Terminé
            </Primary>
            <Primary
              outline
              red
              onClick={() => {
                notify('Demande annulée.');
                go('home');
              }}
            >
              Annuler la demande
            </Primary>
          </div>
        </div>
      </>
    );
  }

  // SUIVI DE LA DEMANDE EN TEMPS RÉEL (APRÈS DEMANDE MÉCANICIEN)
  else if (screen === 'tracking') {
    const steps = [
      'Demande en attente',
      'Demande acceptée',
      'Dépanneur en route',
      'Véhicule pris en charge',
      'Arrivé au garage',
      'Réparation en cours',
      'Réparation terminée'
    ];

    body = (
      <>
        {renderHeader('Suivre ma demande', 'request-confirm')}
        <div className="page">
          <div className="live-status">
            <i /> SYNCHRONISÉE · {activeRequestId} <b>{selectedProvider.eta}</b>
          </div>

          <div className="tracking-centered-wrap">
            <div className="tracking-card tracking-card-spaced">
              <div className="tracking-person">
                <Avatar src={selectedProvider.photo} initials={selectedProvider.initials} />
                <div>
                  <b>{selectedProvider.name}</b>
                  <small>
                    {selectedProvider.job} · ★ {selectedProvider.rating}
                  </small>
                </div>
                <button
                  type="button"
                  className="round-action"
                  onClick={() => go('provider-call')}
                  aria-label="Appeler"
                >
                  <Phone size={17} />
                </button>
              </div>

              <div className="timeline-steps">
                {steps.map((st, idx) => (
                  <button
                    type="button"
                    key={st}
                    className={`timeline-step ${idx <= trackingStep ? 'done' : ''} ${
                      idx === trackingStep ? 'current' : ''
                    }`}
                    onClick={() => setTrackingStep(idx)}
                  >
                    <span className="step-dot">{idx < trackingStep ? '✓' : idx + 1}</span>
                    <span>{st}</span>
                  </button>
                ))}
              </div>

              <div className="diagnostic-box">
                <small>DIAGNOSTIC DU MÉCANICIEN</small>
                <p>
                  Batterie probablement déchargée. Évitez de redémarrer à répétition ; le technicien testera le circuit de charge dès son arrivée.
                </p>
              </div>
            </div>

            <div className="admin-actions">
              <Primary onClick={() => go('chat')}>
                <MessageCircle size={17} /> Écrire au professionnel
              </Primary>
              <Primary outline onClick={() => go('rating')}>
                Terminer & Évaluer
              </Primary>
            </div>
          </div>
        </div>
      </>
    );
  }

  // MESSAGERIE
  else if (screen === 'chat') {
    body = (
      <>
        {renderHeader('Messagerie', 'provider-detail')}
        <div className="chat-container">
          <div className="chat-contact">
            <Avatar src={selectedProvider.photo} initials={selectedProvider.initials} />
            <div>
              <b>{selectedProvider.name}</b>
              <small>
                <i /> En ligne · {selectedProvider.job}
              </small>
            </div>
            <button
              type="button"
              className="round-action"
              onClick={() => go('provider-call')}
              aria-label="Appeler"
            >
              <Phone size={17} />
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((m) => (
              <div className={`message-row ${m.from === 'me' ? 'mine' : ''}`} key={m.id}>
                <div className="message-bubble">
                  {m.text}
                  <small>
                    {m.time} {m.from === 'me' ? '✓✓' : ''}
                  </small>
                </div>
              </div>
            ))}
          </div>

          <div className="chat-compose">
            <button
              type="button"
              className="attach"
              onClick={() => notify('Partage de position GPS envoyé dans la conversation.')}
              aria-label="Joindre"
            >
              <Plus size={20} />
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Écrire un message..."
            />
            <button type="button" className="send-btn" onClick={sendMessage} disabled={!draft.trim()}>
              <Send size={17} />
            </button>
          </div>
        </div>
      </>
    );
  }

  // ÉVALUATION DU SERVICE
  else if (screen === 'rating') {
    body = (
      <>
        {renderHeader('Évaluer le service', 'tracking')}
        <div className="page">
          <div className="auth-card">
            <div className="success-icon">
              <CheckCircle2 size={34} />
            </div>
            <h1 className="center">Réparation terminée</h1>
            <p className="muted center">
              {activeRequestId} · {selectedProvider.name} ({selectedProvider.city})
            </p>

            <h2 className="center subheading">Quelle note donnez-vous ?</h2>
            <div className="rating-stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={n <= rating ? 'star-on' : ''}
                  onClick={() => setRating(n)}
                >
                  <Star fill="currentColor" size={30} />
                </button>
              ))}
            </div>
            <p className="center green-text">{rating} sur 5 · Très bien</p>

            <label className="field">
              <span>COMMENTAIRE</span>
              <textarea
                rows="4"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
            </label>

            <Primary
              onClick={() => {
                notify('Merci ! Votre évaluation a été enregistrée.');
                go('home');
              }}
            >
              Envoyer mon évaluation <ArrowRight size={17} />
            </Primary>
          </div>
        </div>
      </>
    );
  }

  // PROFIL UTILISATEUR CONDUCTEUR (NOM DYNAMIQUE INSCRIT)
  else if (screen === 'profile') {
    body = (
      <>
        {renderHeader('Mon profil', 'home')}
        <div className="page">
          <div className="desktop-two-col">
            <div className="profile-card-box">
              <div className="profile-top">
                <Avatar src={userProfile.avatar} initials={userInitials} large />
                <h2>{userProfile.name}</h2>
                <span>{userProfile.email} · MEMBRE VÉRIFIÉ</span>
                <button type="button" className="edit-profile" onClick={() => go('profile-edit')}>
                  Modifier le profil
                </button>
              </div>

              <div className="profile-stats">
                <div>
                  <b>1 284</b>
                  <small>Total des points</small>
                </div>
                <div>
                  <b>{historyList.length}</b>
                  <small>Interventions</small>
                </div>
                <div>
                  <b>{favorites.length}</b>
                  <small>Favoris</small>
                </div>
              </div>
            </div>

            <div>
              <h2 className="subheading">Méthode de paiement & Paramètres</h2>
              {[
                ['Informations de compte', UserRound, 'profile-edit'],
                ['Mastercard •••• 1234', CreditCard, 'payments'],
                ['Notifications', Bell, 'notifications'],
                ['Confidentialité et sécurité', ShieldCheck, 'privacy'],
                ['Historique des interventions', ClipboardList, 'history'],
                ['Professionnels favoris', Heart, 'favorites'],
                ['Aide et assistance', CircleHelp, 'help']
              ].map(([label, Icon, target]) => (
                <button type="button" className="settings-row" key={label} onClick={() => go(target)}>
                  <Icon size={18} />
                  <span>{label}</span>
                  <ChevronRight size={17} />
                </button>
              ))}
              <button type="button" className="logout" onClick={() => go('login')}>
                <LogOut size={17} /> Déconnecter
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ÉDITION DU PROFIL
  else if (screen === 'profile-edit') {
    body = (
      <>
        {renderHeader('Informations de compte', role === 'Conducteur' ? 'profile' : 'worker-profile')}
        <div className="page">
          <div className="auth-card">
            <Field
              label="NOM COMPLET"
              placeholder="Nom"
              value={userProfile.name}
              onChange={(e) => setUserProfile((v) => ({ ...v, name: e.target.value }))}
            />
            <Field
              label="TÉLÉPHONE"
              placeholder="+213..."
              value={userProfile.phone}
              onChange={(e) => setUserProfile((v) => ({ ...v, phone: e.target.value }))}
            />
            <Field
              label="ADRESSE EMAIL"
              placeholder="Email"
              value={userProfile.email}
              onChange={(e) => setUserProfile((v) => ({ ...v, email: e.target.value }))}
            />
            <Field
              label="VÉHICULE PRINCIPAL"
              placeholder="Véhicule"
              value={userProfile.vehicle}
              onChange={(e) => setUserProfile((v) => ({ ...v, vehicle: e.target.value }))}
            />
            <Primary
              onClick={() => {
                notify('Informations mises à jour');
                go(role === 'Conducteur' ? 'profile' : 'worker-profile');
              }}
            >
              Enregistrer les modifications
            </Primary>
          </div>
        </div>
      </>
    );
  }

  // HISTORIQUE, FAVORIS, NOTIFICATIONS, PARAMÈTRES SECONDAIRES
  else if (screen === 'history') {
    body = (
      <>
        {renderHeader('Historique', 'home')}
        <div className="page">
          <h1>Mes interventions</h1>
          {historyList.map((item) => (
            <div className="history-item" key={item.id}>
              <div className="history-icon">
                <Truck size={19} />
              </div>
              <div>
                <b>{item.title}</b>
                <small>
                  #{item.id} · {item.date} · {item.status}
                </small>
              </div>
              <span>{item.price}</span>
            </div>
          ))}
        </div>
      </>
    );
  } else if (screen === 'favorites') {
    const favItems = allProviders.filter((p) => favorites.includes(p.id) && (p.type !== 'depanneur' || isAlgiersProvider(p)));
    body = (
      <>
        {renderHeader('Mes favoris', 'home')}
        <div className="page">
          <h1>Professionnels favoris</h1>
          <div className="cards-grid-responsive">
            {favItems.map((p) => (
              <ProviderCard
                key={p.id}
                item={p}
                isFavorite
                onToggleFav={toggleFavorite}
                onClick={() => {
                  setSelectedProvider(p);
                  go('provider-detail');
                }}
                onCall={(item) => {
                  setSelectedProvider(item);
                  go('provider-call');
                }}
              />
            ))}
          </div>
          {favItems.length === 0 && (
            <p className="empty">Vous n'avez pas encore de favoris. Cliquez sur l'icône cœur d'un prestataire.</p>
          )}
        </div>
      </>
    );
  } else if (screen === 'notifications') {
    body = (
      <>
        {renderHeader('Notifications', role === 'Administrateur' ? 'admin-dashboard' : role === 'Conducteur' ? 'home' : 'worker-home')}
        <div className="page">
          <h1>Notifications</h1>
          <div className="notification">
            <CheckCircle2 size={20} />
            <div>
              <b>Demande confirmée ({activeRequestId})</b>
              <p>Votre demande d'assistance routière a été prise en charge par {selectedProvider.name}.</p>
              <small>Il y a 5 min</small>
            </div>
          </div>
          <div className="notification">
            <Truck size={20} />
            <div>
              <b>Professionnel en route</b>
              <p>Arrivée estimée dans {selectedProvider.eta} sur votre position GPS.</p>
              <small>Il y a 2 min</small>
            </div>
          </div>
        </div>
      </>
    );
  } else if (['payments', 'privacy', 'help'].includes(screen)) {
    const titles = {
      payments: 'Moyens de paiement',
      privacy: 'Confidentialité et sécurité',
      help: 'Aide et assistance'
    };
    const items =
      screen === 'payments'
        ? ['Mastercard •••• 1234 (Par défaut)', 'Paiement en espèces à l’intervention', 'Ajouter une carte CIB / Edahabia']
        : screen === 'privacy'
        ? ['Changer le mot de passe', 'Partage de position GPS uniquement pendant l’intervention', 'Authentification à deux facteurs']
        : ['Centre d’aide Dépanne Go', 'Contacter le support d’urgence 24/7', 'Conditions générales d’utilisation'];

    body = (
      <>
        {renderHeader(titles[screen], 'profile')}
        <div className="page">
          <h1>{titles[screen]}</h1>
          {items.map((t) => (
            <button
              type="button"
              className="settings-row"
              key={t}
              onClick={() => notify(`${t} — Paramètre enregistré`)}
            >
              <span>{t}</span>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      </>
    );
  }

  // =========================================================================
  // ESPACE PROFESSIONNEL : DÉPANNEUR & MÉCANICIEN
  // =========================================================================
  else if (screen === 'worker-home') {
    body = (
      <>
        {renderHeader(`Section ${role}`)}
        <div className="page home-page">
          <div className="worker-hero">
            <Photo className="worker-hero-photo" src={role === 'Mécanicien' ? SCENES.mechanic : SCENES.towOperator} />
            <div className="worker-hero-copy">
              <div className="eyebrow">ESPACE PROFESSIONNEL · {role.toUpperCase()}</div>
              <h1>Tableau de bord {role}</h1>
              <p className="muted">Gérez vos demandes d'intervention en temps réel et votre disponibilité.</p>
            </div>
          </div>

          <div className="admin-stats">
            <div>
              <small>Demandes reçues</small>
              <b>{workerRequests.length}</b>
            </div>
            <div>
              <small>Acceptées</small>
              <b>{workerRequests.filter((r) => r.status === 'accepted').length + 8}</b>
            </div>
            <div>
              <small>Statut GPS</small>
              <b>{workerOnline ? 'En ligne' : 'Hors ligne'}</b>
            </div>
          </div>

          <div>
            <h2 className="subheading">Actions rapides</h2>
            <button type="button" className="settings-row" onClick={() => go('worker-requests')}>
              <ClipboardList size={18} />
              <span>Demandes d'assistance reçues ({workerRequests.length})</span>
              <ChevronRight size={17} />
            </button>
            <button type="button" className="settings-row" onClick={() => go('worker-history')}>
              <CalendarDays size={18} />
              <span>Historique des interventions</span>
              <ChevronRight size={17} />
            </button>
            <button type="button" className="settings-row" onClick={() => go('worker-profile')}>
              <UserRound size={18} />
              <span>Mon profil {role}</span>
              <ChevronRight size={17} />
            </button>
            <button
              type="button"
              className="settings-row"
              onClick={() => {
                setWorkerOnline((v) => !v);
                notify(!workerOnline ? 'Vous êtes maintenant En ligne' : 'Vous êtes passé Hors ligne');
              }}
            >
              <CheckCircle2 size={18} />
              <span>Disponibilité : {workerOnline ? 'En ligne' : 'Hors ligne'}</span>
              <span className="green-text">Basculer</span>
            </button>
          </div>

          <div className="worker-map-below">
            <h2 className="subheading">Ma position & clients à proximité</h2>
            <p className="muted worker-map-legend">
              <span className="legend-dot legend-self" /> Vous ({role})
              <span className="legend-dot legend-client" /> Clients en attente ({workerRequests.filter((r) => r.status !== 'refused').length})
            </p>
            <InteractiveMap
              tall
              hideUser
              live={false}
              providers={workerMapPoints}
            />
          </div>
        </div>
      </>
    );
  } else if (screen === 'worker-requests') {
    body = (
      <>
        {renderHeader(`Section ${role}`, 'worker-home')}
        <div className="page">
          <div className="eyebrow">SECTION {role.toUpperCase()}</div>
          <h1>Demandes reçues</h1>

          <div className="cards-grid-responsive">
            {workerRequests.map((req) => (
              <div className="admin-card" key={req.id}>
                <div className="tracking-person">
                  <Avatar src={req.avatar} initials={req.initials} />
                  <div>
                    <b>{req.clientName}</b>
                    <small>{req.vehicle}</small>
                  </div>
                  <span className="eta">{req.price}</span>
                </div>

                <div className="req-details-list">
                  <p>
                    <strong>Panne :</strong> {req.issue}
                  </p>
                  <p>
                    <strong>Localisation :</strong> {req.location} ({req.time})
                  </p>
                  <p>
                    <strong>Statut :</strong>{' '}
                    <span className="green-text">
                      {req.status === 'accepted'
                        ? 'Acceptée'
                        : req.status === 'refused'
                        ? 'Refusée'
                        : 'En attente de réponse'}
                    </span>
                  </p>
                </div>

                <InteractiveMap small customCenter={req.coords} customLabel={`Position de ${req.clientName}`} />

                <div className="admin-actions">
                  <button
                    type="button"
                    className="btn btn-red"
                    onClick={() => {
                      setWorkerRequests((list) =>
                        list.map((item) => (item.id === req.id ? { ...item, status: 'refused' } : item))
                      );
                      notify(`Demande de ${req.clientName} refusée`);
                    }}
                  >
                    REFUSER
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setWorkerRequests((list) =>
                        list.map((item) => (item.id === req.id ? { ...item, status: 'accepted' } : item))
                      );
                      notify(`Demande de ${req.clientName} acceptée !`);
                    }}
                  >
                    ACCEPTER
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  } else if (screen === 'worker-history') {
    body = (
      <>
        {renderHeader('Historique professionnel', 'worker-home')}
        <div className="page">
          <h1>Interventions réalisées</h1>
          {[
            { title: 'Dépannage batterie · Renault Clio', date: '03/12/2026', amount: '1 500 DA' },
            { title: 'Diagnostic moteur · VW Tiguan', date: '01/12/2026', amount: '2 000 DA' },
            { title: 'Remorquage plateau · Peugeot 308', date: '28/11/2026', amount: '2 500 DA' }
          ].map((h) => (
            <div className="history-item" key={h.title}>
              <div className="history-icon">
                <ClipboardList size={19} />
              </div>
              <div>
                <b>{h.title}</b>
                <small>{h.date} · Terminée</small>
              </div>
              <span>{h.amount}</span>
            </div>
          ))}
        </div>
      </>
    );
  } else if (screen === 'worker-profile') {
    body = (
      <>
        {renderHeader('Profil professionnel', 'worker-home')}
        <div className="page">
          <div className="auth-card">
            <div className="profile-top">
              <Avatar
                src={role === 'Mécanicien' ? MECHANIC_PROVIDERS[0].photo : (DEPANNAGE_PROVIDERS.find(isAlgiersProvider) || DEPANNAGE_PROVIDERS[0]).photo}
                initials={role === 'Mécanicien' ? 'RD' : 'ZN'}
                large
              />
              <h2>{userProfile.name !== 'Utilisateur Dépanne Go' ? userProfile.name : role === 'Mécanicien' ? 'Rafik Diagnostic' : 'Zineddine Nabach'}</h2>
              <span>{role} · Professionnel vérifié</span>
              <button type="button" className="edit-profile" onClick={() => go('profile-edit')}>
                Modifier le profil
              </button>
            </div>
            <div className="profile-stats">
              <div>
                <b>4.9</b>
                <small>Note</small>
              </div>
              <div>
                <b>148</b>
                <small>Interventions</small>
              </div>
              <div>
                <b>98%</b>
                <small>Réussite</small>
              </div>
            </div>
            <button type="button" className="logout" onClick={() => go('login')}>
              <LogOut size={17} /> Déconnexion
            </button>
          </div>
        </div>
      </>
    );
  }

  // =========================================================================
  // LES 7 ÉCRANS DE L'ESPACE ADMINISTRATEUR
  // =========================================================================
  else if (screen === 'admin-dashboard') {
    body = (
      <>
        {renderHeader('Tableau de bord Administrateur')}
        <div className="page">
          <div className="eyebrow">ESPACE ADMINISTRATEUR · SUPERVISION</div>
          <h1>Tableau de bord</h1>

          <div className="admin-stats four-cols">
            <div>
              <small>Total Employés</small>
              <b>{employees.length + 100}</b>
            </div>
            <div>
              <small>Disponible cette semaine</small>
              <b>37</b>
            </div>
            <div>
              <small>Heures totales</small>
              <b>140:15:00</b>
            </div>
            <div>
              <small>Restant / Attribué</small>
              <b>103:15:00</b>
            </div>
          </div>

          <div className="desktop-two-col">
            <div className="admin-card">
              <h2>Interventions de cette semaine</h2>
              <p>Suivi global des dépanneurs et mécaniciens actifs sur le réseau.</p>
              <div className="admin-stats">
                <div>
                  <small>Total heures</small>
                  <b>140:15</b>
                </div>
                <div>
                  <small>Attribué</small>
                  <b>103:15</b>
                </div>
                <div>
                  <small>Restant</small>
                  <b>46:45</b>
                </div>
              </div>
              <Primary onClick={() => go('admin-history')}>Interventions totales</Primary>
              <Primary outline onClick={() => setAdminConfirm(true)}>
                Exporter le rapport hebdomadaire
              </Primary>
            </div>

            <div className="admin-card">
              <h2>Gestion rapide des équipes</h2>
              <button type="button" className="settings-row" onClick={() => go('admin-employees')}>
                <Users size={18} />
                <span>Tous les employés ({employees.length})</span>
                <ChevronRight size={17} />
              </button>
              <button type="button" className="settings-row" onClick={() => go('admin-search')}>
                <Search size={18} />
                <span>Recherche d’employés</span>
                <ChevronRight size={17} />
              </button>
              <button type="button" className="settings-row" onClick={() => go('admin-employee-detail')}>
                <UserRound size={18} />
                <span>Détails de l’employé ({selectedEmployee.name})</span>
                <ChevronRight size={17} />
              </button>
              <button type="button" className="settings-row" onClick={() => go('admin-profile')}>
                <Settings size={18} />
                <span>Informations du profil administrateur</span>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          {adminConfirm && (
            <div className="confirm-overlay" onClick={() => setAdminConfirm(false)}>
              <div className="admin-card" onClick={(e) => e.stopPropagation()}>
                <h2>Confirmer</h2>
                <p>Pour exporter le tableau de bord hebdomadaire, cliquez sur Exporter.</p>
                <div className="admin-actions">
                  <button type="button" className="btn btn-outline" onClick={() => setAdminConfirm(false)}>
                    Annuler
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setAdminConfirm(false);
                      notify('Rapport hebdomadaire exporté avec succès !');
                    }}
                  >
                    Exporter
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </>
    );
  } else if (screen === 'admin-employees' || screen === 'admin-search') {
    const filteredEmps = employees.filter(
      (e) =>
        e.name.toLowerCase().includes(employeeSearch.toLowerCase()) ||
        e.role.toLowerCase().includes(employeeSearch.toLowerCase())
    );

    body = (
      <>
        {renderHeader(screen === 'admin-search' ? 'Recherche d’employés' : 'Tous les employés', 'admin-dashboard')}
        <div className="page">
          <div className="eyebrow">GESTION DÉPANNEURS & MÉCANICIENS</div>
          <h1>{screen === 'admin-search' ? 'Recherche' : 'Tous les employés'}</h1>

          <div className="admin-emp-toolbar">
            <div className="search-input">
              <Search size={17} />
              <input
                placeholder="Rechercher Rafik diagnostic, Zineddine, Fares..."
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
              />
            </div>
            <Primary onClick={() => go('admin-employee-add')}>
              <Plus size={17} /> Ajouter un dépanneur / mécanicien
            </Primary>
          </div>

          <div className="cards-grid-responsive">
            {filteredEmps.map((emp) => (
              <button
                type="button"
                className="settings-row employee-row"
                key={emp.id}
                onClick={() => {
                  setSelectedEmployeeId(emp.id);
                  go('admin-employee-detail');
                }}
              >
                <Avatar src={emp.photo} initials={emp.initials} />
                <div className="emp-info-col">
                  <b>{emp.name}</b>
                  <small>
                    {emp.role} · ★ {emp.rating} · {emp.status}
                  </small>
                </div>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
          {filteredEmps.length === 0 && <p className="empty">Aucun employé trouvé.</p>}
        </div>
      </>
    );
  } else if (screen === 'admin-employee-detail') {
    body = (
      <>
        {renderHeader('Détails de l’employé', 'admin-employees')}
        <div className="page">
          <div className="desktop-two-col">
            <div className="admin-card">
              <div className="profile-top">
                <Avatar src={selectedEmployee.photo} initials={selectedEmployee.initials} large />
                <h2>{selectedEmployee.name}</h2>
                <span>
                  {selectedEmployee.role} · {selectedEmployee.email}
                </span>
              </div>

              <div className="admin-stats">
                <div>
                  <small>Soumises</small>
                  <b>{selectedEmployee.weeklyHours}</b>
                </div>
                <div>
                  <small>Attribuées</small>
                  <b>{selectedEmployee.annualHours}</b>
                </div>
                <div>
                  <small>Statut</small>
                  <b>{selectedEmployee.status}</b>
                </div>
              </div>

              <div className="admin-actions">
                <Primary outline onClick={() => go('admin-performance')}>
                  Vue hebdomadaire
                </Primary>
                <Primary onClick={() => go('admin-employee-edit')}>
                  Modifier le profil
                </Primary>
              </div>
            </div>

            <div>
              <h2 className="subheading">Horaires & Services de la semaine</h2>
              {selectedEmployee.schedule.map((slot) => (
                <div className="admin-card" key={slot.day}>
                  <div className="row-between">
                    <b>{slot.day}</b>
                    <span className="green-text">Soumises : {slot.service}</span>
                  </div>
                  <div className="row-between">
                    <small>{slot.start}</small>
                    <small>──────────────</small>
                    <small>{slot.end}</small>
                  </div>
                </div>
              ))}
              <Primary
                onClick={() => {
                  setWeekLocked((v) => !v);
                  notify(weekLocked ? 'Semaine déverrouillée' : 'Cette semaine a été verrouillée');
                }}
              >
                {weekLocked ? <Unlock size={16} /> : <Lock size={16} />}{' '}
                {weekLocked ? 'Semaine verrouillée (Déverrouiller)' : 'Verrouiller cette semaine'}
              </Primary>
            </div>
          </div>
        </div>
      </>
    );
  } else if (screen === 'admin-performance') {
    body = (
      <>
        {renderHeader('Employee Details', 'admin-employee-detail')}
        <div className="page">
          <h1>{selectedEmployee.name} — Suivi des semaines</h1>
          <div className="cards-grid-responsive">
            {[
              { label: 'Cette semaine', sub: '40 hrs', attr: '28 hrs', rest: '12 hrs' },
              { label: 'Semaine 41 (Sep 20-26)', sub: '40 hrs', attr: '40 hrs', rest: '0 hrs' },
              { label: 'Semaine 40 (Sep 13-19)', sub: '40 hrs', attr: '40 hrs', rest: '0 hrs' },
              { label: 'Semaine 39 (Sep 6-12)', sub: '50 hrs', attr: '40 hrs', rest: '10 hrs' }
            ].map((w) => (
              <div className="admin-card" key={w.label}>
                <b>{w.label}</b>
                <div className="admin-stats">
                  <div>
                    <small>Soumises</small>
                    <b>{w.sub}</b>
                  </div>
                  <div>
                    <small>Attribuées</small>
                    <b>{w.attr}</b>
                  </div>
                  <div>
                    <small>Restant</small>
                    <b>{w.rest}</b>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Primary outline onClick={() => notify('Planning partagé avec l’employé')}>
            <Share2 size={16} /> Partager avec l’employé
          </Primary>
        </div>
      </>
    );
  } else if (screen === 'admin-employee-add') {
    body = (
      <>
        {renderHeader('Nouveau professionnel', 'admin-employees')}
        <div className="page">
          <div className="eyebrow">GESTION DÉPANNEURS & MÉCANICIENS</div>
          <h1>Ajouter un professionnel</h1>
          <p className="muted">
            Il apparaîtra tout de suite dans la liste des employés, et côté conducteur dans la liste et sur la carte.
          </p>
          <AdminAddPro
            onCancel={() => go('admin-employees')}
            onCreate={(d) => {
              const pro = createPro({ name: d.name, roleLabel: d.role, phone: d.phone, email: d.email, commune: d.commune });
              notify(`${pro.name} ajouté (${d.role} · ${d.commune})`);
              go('admin-employees');
            }}
          />
        </div>
      </>
    );
  } else if (screen === 'admin-employee-edit') {
    body = (
      <>
        {renderHeader(selectedEmployee.name, 'admin-employee-detail')}
        <div className="page">
          <div className="auth-card">
            <div className="profile-top">
              <Avatar src={selectedEmployee.photo} initials={selectedEmployee.initials} xl />
              <h2>{selectedEmployee.name}</h2>
              <span>{selectedEmployee.role}</span>
            </div>

            <Field
              label="NOM"
              value={selectedEmployee.name}
              onChange={(e) =>
                setEmployees((list) =>
                  list.map((emp) => (emp.id === selectedEmployee.id ? { ...emp, name: e.target.value } : emp))
                )
              }
            />
            <Field
              label="ADRESSE EMAIL"
              value={selectedEmployee.email}
              onChange={(e) =>
                setEmployees((list) =>
                  list.map((emp) => (emp.id === selectedEmployee.id ? { ...emp, email: e.target.value } : emp))
                )
              }
            />

            <div className="admin-actions">
              <Primary
                outline
                onClick={() => notify(`Lien de réinitialisation envoyé à ${selectedEmployee.email}`)}
              >
                <KeyRound size={16} /> Réinitialiser le mot de passe
              </Primary>
              <Primary
                outline
                red
                onClick={() => {
                  if (employees.length <= 1) {
                    notify('Impossible de supprimer le dernier employé.');
                    return;
                  }
                  const remaining = employees.filter((e) => e.id !== selectedEmployee.id);
                  setEmployees(remaining);
                  if (selectedEmployee.providerId) {
                    setCustomPros((list) => list.filter((p) => p.id !== selectedEmployee.providerId));
                  }
                  setSelectedEmployeeId(remaining[0].id);
                  notify('Compte employé supprimé');
                  go('admin-employees');
                }}
              >
                <Trash2 size={16} /> Supprimer le compte
              </Primary>
            </div>
          </div>
        </div>
      </>
    );
  } else if (screen === 'admin-history') {
    body = (
      <>
        {renderHeader('Historique des interventions', 'admin-dashboard')}
        <div className="page">
          <h1>Historique global des interventions</h1>
          {historyList.map((h) => (
            <div className="history-item" key={h.id}>
              <div className="history-icon">
                <ClipboardList size={19} />
              </div>
              <div>
                <b>{h.title}</b>
                <small>
                  #{h.id} · {h.date} · {h.status}
                </small>
              </div>
              <span>{h.price}</span>
            </div>
          ))}
        </div>
      </>
    );
  } else if (screen === 'admin-profile') {
    body = (
      <>
        {renderHeader('Profil administrateur', 'admin-dashboard')}
        <div className="page">
          <div className="auth-card">
            <div className="profile-top">
              <Avatar src={DEFAULT_ADMIN_AVATAR} initials="AD" large />
              <h2>{adminProfile.name}</h2>
              <span>Compte Administrateur Principal</span>
            </div>
            <Field
              label="NOM"
              value={adminProfile.name}
              onChange={(e) => setAdminProfile((p) => ({ ...p, name: e.target.value }))}
            />
            <Field
              label="ADRESSE EMAIL"
              value={adminProfile.email}
              onChange={(e) => setAdminProfile((p) => ({ ...p, email: e.target.value }))}
            />
            <Field
              label="TÉLÉPHONE"
              value={adminProfile.phone}
              onChange={(e) => setAdminProfile((p) => ({ ...p, phone: e.target.value }))}
            />
            <Primary onClick={() => notify('Profil administrateur enregistré')}>
              Enregistrer les informations
            </Primary>
            <Primary outline red onClick={() => go('login')}>
              <LogOut size={17} /> Déconnexion
            </Primary>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className={`app-shell ${isAuthOrIntro ? 'is-intro' : 'is-workspace'}`}>
      {!isAuthOrIntro && (
        <aside className="desktop-sidebar">
          <div className="sidebar-brand">
            <Logo />
            <span className="sidebar-badge">{role}</span>
          </div>

          <div className="sidebar-section-title">NAVIGATION</div>
          <nav className="sidebar-nav">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`sidebar-link ${screen === item.id ? 'active' : ''}`}
                  onClick={() => go(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="sidebar-section-title">CHANGER D’ESPACE</div>
          <div className="sidebar-roles">
            {['Conducteur', 'Dépanneur', 'Mécanicien', 'Administrateur'].map((r) => (
              <button
                type="button"
                key={r}
                className={`sidebar-role-btn ${role === r ? 'selected' : ''}`}
                onClick={() => {
                  setRole(r);
                  navigateByRole(r);
                  notify(`Espace ${r} activé`);
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <button type="button" className="sidebar-logout" onClick={() => go('login')}>
            <LogOut size={16} /> Déconnexion
          </button>
        </aside>
      )}

      <main className="main-viewport">
        <div className="screen-anim" key={screen}>
          {body}
        </div>

        {!isAuthOrIntro && (
          <nav className="bottom-nav">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={screen === item.id ? 'tab-active' : ''}
                  onClick={() => go(item.id)}
                >
                  <Icon size={19} />
                  <small>{item.label}</small>
                </button>
              );
            })}
          </nav>
        )}
      </main>

      {menu && (
        <div className="overlay" onClick={() => setMenu(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-top">
              <Logo />
              <button type="button" className="back" onClick={() => setMenu(false)}>
                <X />
              </button>
            </div>
            <div className="role-label">THÈME</div>
            <div className="drawer-theme"><ThemeSwitch /></div>
            <div className="role-label">ESPACE UTILISATEUR</div>
            {['Conducteur', 'Dépanneur', 'Mécanicien', 'Administrateur'].map((r) => (
              <button
                type="button"
                key={r}
                className={`role-option ${role === r ? 'role-selected' : ''}`}
                onClick={() => {
                  setRole(r);
                  navigateByRole(r);
                  notify(`Espace ${r} sélectionné`);
                }}
              >
                {r}
                <ChevronRight size={16} />
              </button>
            ))}
            <div className="role-label">NAVIGATION</div>
            {navItems.map((item) => (
              <button type="button" className="drawer-link" key={item.id} onClick={() => go(item.id)}>
                {item.label}
                <ChevronRight size={16} />
              </button>
            ))}
          </aside>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
