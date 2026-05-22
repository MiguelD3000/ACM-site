import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  // Contact Form State
  const [formData, setFormData] = useState({ name: '', phone: '', service: 'AC Repair', message: '' });
  
  // Immersive Calculator States
  const [sqFt, setSqFt] = useState(2000);
  const [systemType, setSystemType] = useState('heatpump');
  const [efficiency, setEfficiency] = useState('standard');
  const [calculatedPrice, setCalculatedPrice] = useState({ min: 4500, max: 6200 });

  // Carousel State
  const [currentReview, setCurrentReview] = useState(0);

  // Live Demand Engine State
  const [liveDemand, setLiveDemand] = useState({ level: 'High', color: 'text-orange-400 animate-pulse', bg: 'bg-orange-500/10' });
  // UI theme driven by local weather or season: 'default' | 'hot' | 'cold' | 'mild'
  const [theme, setTheme] = useState('default');
  // Current weather readout (when available)
  const [currentWeather, setCurrentWeather] = useState(null);
  const [tempUnit, setTempUnit] = useState('C');
  const [weatherOpen, setWeatherOpen] = useState(false);

  const weatherIconMap = (code) => {
    if (code === 0) return { icon: '☀️', label: 'Sunny' };
    if ([1,2,3].includes(code)) return { icon: '🌤️', label: 'Mostly Sunny' };
    if ([45,48].includes(code)) return { icon: '🌫️', label: 'Foggy' };
    if ([51,53,55,56,57].includes(code)) return { icon: '🌦️', label: 'Light Rain' };
    if ([61,63,65,66,67,80,81,82].includes(code)) return { icon: '🌧️', label: 'Rainy' };
    if ([71,73,75,77].includes(code)) return { icon: '🌨️', label: 'Snowy' };
    if ([95,96,99].includes(code)) return { icon: '⛈️', label: 'Stormy' };
    return { icon: '🌤️', label: 'Mild' };
  };

  const formatTemperature = (tempC) => {
    if (tempUnit === 'F') return `${Math.round((tempC * 9) / 5 + 32)}°F`;
    return `${Math.round(tempC)}°C`;
  };

  const getSizingRecommendation = (area) => {
    if (area <= 1500) {
      return {
        label: '2.5-Ton Compact Condenser',
        description: 'Perfect for smaller homes and tighter single-zone systems.',
        icon: '🧊',
        width: 38,
        band: 'compact',
      };
    }
    if (area <= 2500) {
      return {
        label: '3.5-Ton Standard Split',
        description: 'Balanced capacity for mid-size homes and reliable comfort.',
        icon: '❄️',
        width: 72,
        band: 'standard',
      };
    }
    return {
      label: '4.0-Ton Dual-Zone Split',
      description: 'Premium multi-zone coverage for large properties over 2,500 sq ft.',
      icon: '🌬️',
      width: 100,
      band: 'dual',
    };
  };

  // Reviews Data Array
  const reviews = [
    { name: "Sarah M.", role: "Residential Homeowner", initial: "SM", quote: "Above Comfort Mechanical replaced our dual compressor system in a brutal summer heatwave. They were fast, clean, and completely precise with code compliance." },
    { name: "David K.", role: "Commercial Property Manager", initial: "DK", quote: "The engineering team handled our warehouse multi-split system installation without disrupting our operations. Their cost calculator was dead-on accurate." },
    { name: "Elena R.", role: "Homeowner & Architect", initial: "ER", quote: "Absolute structural experts. Their upfront pricing policy meant zero surprises on a highly complex attic air handler reconfiguration. Five stars!" }
  ];

  // Dynamic Cost Calculation Algorithm
  useEffect(() => {
    let baseCostPerSqFt = 2.2;
    if (systemType === 'ac-only') baseCostPerSqFt = 1.8;
    if (systemType === 'premium-hvac') baseCostPerSqFt = 3.1;

    let efficiencyMultiplier = 1.0;
    if (efficiency === 'high') efficiencyMultiplier = 1.35;
    if (efficiency === 'ultra') efficiencyMultiplier = 1.65;

    const computedBase = sqFt * baseCostPerSqFt * efficiencyMultiplier;
    const min = Math.round(computedBase);
    const max = Math.round(computedBase * 1.22);

    setCalculatedPrice({ min, max });
  }, [sqFt, systemType, efficiency]);

  // Automated Carousel Tracker
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentReview((prev) => (prev + 1) % reviews.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Live Outage / Urgency Simulator based on current seasonal bounds
  useEffect(() => {
    const hours = new Date().getHours();
    if (hours > 20 || hours < 6) {
      setLiveDemand({ level: 'Critical Emergency Mode Only', color: 'text-red-400 animate-pulse', bg: 'bg-red-500/10' });
    } else {
      setLiveDemand({ level: 'Elevated Seasonal Demand', color: 'text-amber-400 font-semibold', bg: 'bg-amber-500/10' });
    }
  }, []);

  // Weather-adaptive UI theme: attempt geolocation -> open-meteo, fallback to season
  useEffect(() => {
    let mounted = true;

    const applyThemeFromTemp = (tempC) => {
      if (!mounted) return;
      if (tempC >= 30) setTheme('hot');
      else if (tempC <= 5) setTheme('cold');
      else setTheme('mild');
    };

    const fallbackByMonth = () => {
      const m = new Date().getMonth() + 1; // 1-12
      if ([6,7,8].includes(m)) return 'hot';
      if ([12,1,2].includes(m)) return 'cold';
      return 'mild';
    };

    if (navigator && navigator.geolocation) {
      const geoTimeout = setTimeout(() => {
        if (mounted) setTheme(fallbackByMonth());
      }, 3000);

      navigator.geolocation.getCurrentPosition(async (pos) => {
        clearTimeout(geoTimeout);
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&temperature_unit=celsius&windspeed_unit=kmh&hourly=relativehumidity_2m,windspeed_10m&timezone=auto`);
          if (!res.ok) throw new Error('weather fetch failed');
          const data = await res.json();
          if (data && data.current_weather && typeof data.current_weather.temperature === 'number') {
            applyThemeFromTemp(data.current_weather.temperature);
            let humidity = null;
            let windspeed = null;
            if (data.hourly && data.hourly.time && data.hourly.relativehumidity_2m && data.hourly.windspeed_10m) {
              const index = data.hourly.time.indexOf(data.current_weather.time);
              if (index !== -1) {
                humidity = data.hourly.relativehumidity_2m[index];
                windspeed = data.hourly.windspeed_10m[index];
              }
            }
            setCurrentWeather({
              tempC: data.current_weather.temperature,
              code: data.current_weather.weathercode,
              humidity,
              windspeed,
            });
          } else {
            setTheme(fallbackByMonth());
          }
        } catch (err) {
          setTheme(fallbackByMonth());
          setCurrentWeather(null);
        }
      }, () => {
        clearTimeout(geoTimeout);
        if (mounted) setTheme(fallbackByMonth());
        setCurrentWeather(null);
      }, { timeout: 2500 });
    } else {
      setTheme(fallbackByMonth());
    }

    return () => { mounted = false; };
  }, []);

  // Before/After Slider component (inline)
  const BeforeAfterSlider = () => {
    const [pos, setPos] = useState(50);

    return (
      <div className="ba-section max-w-6xl mx-auto my-16 px-6">
        <div className="text-center mb-6">
          <span className="text-blue-900 font-extrabold text-xs uppercase tracking-widest bg-blue-50 border border-blue-100 px-3 py-1 rounded-md">Air Quality</span>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-3">Before & After — Duct Cleaning Impact</h3>
          <p className="text-slate-500 mt-2">Slide to reveal the difference between neglected ductwork and professionally cleaned systems.</p>
        </div>

        <div className="ba-container rounded-2xl overflow-hidden shadow-lg relative touch-none select-none">
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
          />
          <div className="ba-image ba-before" />
          <div className="ba-image ba-after" style={{ width: `${pos}%` }} />

          <div className="ba-handle" style={{ left: `${pos}%` }}>
            <div className="ba-handle-line" />
            <div className="ba-handle-circle">◉</div>
          </div>

          <div className="ba-label left">Before — Dirty</div>
          <div className="ba-label right">After — Clean</div>
        </div>

        <div className="flex justify-center mt-5">
          <a href="#contact" className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-4 rounded-xl">Book Preventative Tune-up</a>
        </div>
      </div>
    );
  };

  // Interactive System Mapping component (Hot/Cold Diagnostic)
  const InteractiveMap = () => {
    const [active, setActive] = useState(null);
    const [popupOpen, setPopupOpen] = useState(false);

    const diagnostics = {
      condenser: {
        title: 'Outdoor Condenser',
        text: 'Loud buzzing or failure to start? Often a failing contactor or capacitor. Click to route an emergency tech with probable part identified.',
        service: 'Outdoor Condenser Emergency',
      },
      airhandler: {
        title: 'Indoor Air Handler / Furnace',
        text: 'Short-cycling or strange odors suggest airflow restriction or burner issues. We can dispatch a diagnostic tech to confirm and repair.',
        service: 'Indoor Air Handler Diagnostic',
      },
      vents: {
        title: 'Room Vents & Ducts',
        text: 'Weak flow or uneven temperatures usually trace to blocked ducts or disconnected runs. Book a preventative tune-up now.',
        service: 'Duct Cleaning / Vent Repair',
      }
    };

    const routeToBooking = (id) => {
      if (!diagnostics[id]) return;
      setFormData({ ...formData, service: diagnostics[id].service });
      const el = document.getElementById('contact');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const openDiagnostic = (id) => {
      setActive(id);
      setPopupOpen(true);
    };

    return (
      <section id="diagnostics" className="imap-section py-16 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-6">
          <span className="text-blue-900 font-extrabold text-xs uppercase tracking-widest bg-blue-50 border border-blue-100 px-3 py-1 rounded-md">Diagnostics</span>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-3">Interactive System Mapping — Hot / Cold Diagnostic</h3>
          <p className="text-slate-500 mt-2">Click a component to reveal likely causes and quick routing options.</p>
        </div>

        <div className="imap-container bg-white rounded-2xl shadow-lg p-6 flex flex-col md:flex-row items-center gap-6">
          <div className="imap-graphic w-full md:w-2/3">
            <svg viewBox="0 0 600 360" className="w-full h-auto" role="img" aria-label="System map">
              {/* House outline */}
              <rect x="12" y="80" width="576" height="260" rx="12" fill="#f8fafc" stroke="#e6eefb" />
              {/* Roof */}
              <polygon points="300,10 40,100 560,100" fill="#e6eefb" />

              {/* Outdoor condenser (clickable) */}
              <g className="imap-spot" tabIndex={0} role="button" onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); openDiagnostic('condenser'); }} onKeyDown={(e)=>{ if(e.key==='Enter') { openDiagnostic('condenser'); } }} aria-label="Outdoor condenser" transform="translate(460,180)">
                <rect x="0" y="0" width="90" height="70" rx="8" fill="#f1f5f9" stroke="#cbd5e1" />
                <circle cx="22" cy="35" r="16" fill="#e11d48" opacity="0.12" />
                <text x="46" y="40" fontSize="12" textAnchor="middle" fill="#0b1220">Condenser</text>
              </g>

              {/* Indoor air handler */}
              <g className="imap-spot" tabIndex={0} role="button" onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); openDiagnostic('airhandler'); }} onKeyDown={(e)=>{ if(e.key==='Enter') { openDiagnostic('airhandler'); } }} aria-label="Indoor air handler" transform="translate(120,160)">
                <rect x="0" y="0" width="120" height="70" rx="8" fill="#f1f5f9" stroke="#cbd5e1" />
                <text x="60" y="40" fontSize="12" textAnchor="middle" fill="#0b1220">Air Handler</text>
              </g>

              {/* Vents layout (three circles representing rooms) */}
              <g className="imap-spot" tabIndex={0} role="button" onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); openDiagnostic('vents'); }} onKeyDown={(e)=>{ if(e.key==='Enter') { openDiagnostic('vents'); } }} aria-label="Room vents" transform="translate(250,220)">
                <circle cx="0" cy="0" r="18" fill="#e2e8f0" stroke="#cbd5e1" />
                <circle cx="50" cy="0" r="18" fill="#e2e8f0" stroke="#cbd5e1" />
                <circle cx="100" cy="0" r="18" fill="#e2e8f0" stroke="#cbd5e1" />
                <text x="50" y="35" fontSize="12" textAnchor="middle" fill="#0b1220">Vents</text>
              </g>

              {/* Connective lines */}
              <line x1="180" y1="195" x2="250" y2="195" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
              <line x1="330" y1="195" x2="460" y2="195" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
            </svg>
          </div>

          <div className="imap-panel w-full md:w-1/3 p-4 rounded-xl bg-slate-50" onClick={(e) => e.stopPropagation()}>
            {!popupOpen && (
              <div className="text-slate-600">Select a component to view quick diagnostics and routing options.</div>
            )}

            {popupOpen && active && (
              <div>
                <h4 className="font-bold text-slate-900">{diagnostics[active].title}</h4>
                <p className="text-sm text-slate-600 mt-2">{diagnostics[active].text}</p>
                <div className="mt-4 flex gap-3">
                  <button className="imap-cta bg-blue-900 text-white py-2 px-3 rounded-lg font-bold text-sm" onClick={() => routeToBooking(active)}>Route Emergency Tech</button>
                  <button className="imap-dismiss bg-white border border-slate-200 py-2 px-3 rounded-lg text-sm" onClick={() => setPopupOpen(false)}>Close</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  };

  // Symptom Soundboard Diagnostic Tool
  const SymptomSoundboard = () => {
    const [selected, setSelected] = useState(null);
    const [playing, setPlaying] = useState(false);
    const audioCtxRef = useRef(null);
    const sourceRef = useRef(null);
    const timeoutRef = useRef(null);

    const symptoms = [
      {
        id: 'screech',
        title: 'The Screech',
        sound: 'High-pitched belt slip or failing blower motor bearing',
        diagnosis: 'This sound typically points to an unseated fan blade or a failing blower motor assembly. Don’t let it warp the housing.',
        service: 'Blower Motor Assembly Service',
      },
      {
        id: 'clunk',
        title: 'The Metal Clunk',
        sound: 'Heavy mechanical impact from a loose compressor mount or broken mounting bracket',
        diagnosis: 'A single metal clunk usually means a loose compressor or damaged refrigerant line support. Book a tech with mounting hardware stocked.',
        service: 'Compressor Mount Repair',
      },
      {
        id: 'thump',
        title: 'The Rhythmic Thumping',
        sound: 'Pulsing vibration from an unbalanced fan cage or damaged blower pulley',
        diagnosis: 'This sound typically points to an unbalanced fan blade or failing pulley bearing. Don’t let it warp the housing.',
        service: 'Fan Balance & Pulley Repair',
      },
      {
        id: 'buzz',
        title: 'The Electric Buzz',
        sound: 'Steady buzzing from a failing contactor, capacitor, or compressor clutch',
        diagnosis: 'Electric buzzing often means a failing contactor capacitor or compressor clutch. Book a tech with replacement parts ready.',
        service: 'Electrical Component Replacement',
      }
    ];

    const stopSound = () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (sourceRef.current) {
        try { sourceRef.current.stop(); } catch (error) {}
        sourceRef.current.disconnect();
        sourceRef.current = null;
      }
      setPlaying(false);
    };

    const playSound = (symptom) => {
      stopSound();
      setSelected(symptom.id);
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = audioCtxRef.current || new AudioContext();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      const osc = ctx.createOscillator();
      osc.connect(gain);
      sourceRef.current = osc;

      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0, now);

      switch (symptom.id) {
        case 'screech':
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(1700, now);
          osc.frequency.exponentialRampToValueAtTime(900, now + 1.2);
          gain.gain.linearRampToValueAtTime(0.24, now + 0.08);
          gain.gain.setValueAtTime(0.24, now + 0.5);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
          break;
        case 'clunk':
          osc.type = 'square';
          osc.frequency.setValueAtTime(120, now);
          gain.gain.linearRampToValueAtTime(0.4, now + 0.02);
          gain.gain.setValueAtTime(0.4, now + 0.08);
          gain.gain.linearRampToValueAtTime(0, now + 0.35);
          break;
        case 'thump':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(70, now);
          gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
          gain.gain.setValueAtTime(0.2, now + 0.1);
          gain.gain.linearRampToValueAtTime(0, now + 0.75);
          break;
        case 'buzz':
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(340, now);
          gain.gain.linearRampToValueAtTime(0.16, now + 0.03);
          gain.gain.setValueAtTime(0.16, now + 0.35);
          gain.gain.linearRampToValueAtTime(0, now + 1.1);
          break;
        default:
          osc.type = 'sine';
          osc.frequency.setValueAtTime(220, now);
          gain.gain.linearRampToValueAtTime(0.15, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      }

      osc.start(now);
      timeoutRef.current = window.setTimeout(() => stopSound(), 1400);
      setPlaying(true);
    };

    const routeToBooking = (symptom) => {
      const entry = symptoms.find((item) => item.id === symptom);
      if (!entry) return;
      setFormData({ ...formData, service: entry.service });
      const el = document.getElementById('contact');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
      <section className="symptom-soundboard py-16 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-6">
          <span className="text-blue-900 font-extrabold text-xs uppercase tracking-widest bg-blue-50 border border-blue-100 px-3 py-1 rounded-md">Soundboard</span>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-3">Symptom Soundboard Diagnostic Tool</h3>
          <p className="text-slate-500 mt-2">Click the sound cards to hear common HVAC failure noises and get the exact diagnosis.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {symptoms.map((symptom) => (
            <button
              key={symptom.id}
              type="button"
              className={`sound-card group rounded-3xl border p-6 text-left transition-all duration-300 ${selected === symptom.id ? 'border-blue-900 bg-blue-50 shadow-lg' : 'border-slate-200 bg-white hover:border-blue-900/40 hover:shadow-xl'}`}
              onClick={() => playSound(symptom)}
              aria-pressed={selected === symptom.id}
            >
              <div className="mb-4 text-xs uppercase tracking-[0.24em] text-slate-500">{symptom.title}</div>
              <div className="soundwave mb-5">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <p className="text-sm text-slate-700">{symptom.sound}</p>
              <div className="mt-4 text-xs text-slate-500">{playing && selected === symptom.id ? 'Playing audio...' : 'Tap to play'}</div>
            </button>
          ))}
        </div>

        {selected && (
          <div className="symptom-detail rounded-3xl border border-blue-900/10 bg-blue-50 p-6 shadow-inner">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <h4 className="text-xl font-bold text-slate-900">{symptoms.find((item) => item.id === selected).title}</h4>
                <p className="mt-3 text-slate-600">{symptoms.find((item) => item.id === selected).diagnosis}</p>
              </div>
              <button
                type="button"
                onClick={() => routeToBooking(selected)}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-5 py-3 rounded-2xl shadow-lg transition-all"
              >
                Book a Tech with this Part Stocked
              </button>
            </div>
          </div>
        )}
      </section>
    );
  };

  // Thermal Health Score Quiz component
  const ThermalHealthQuiz = () => {
    const questions = [
      {
        id: 'age',
        question: 'How old is the current exterior unit?',
        options: [
          { label: 'Less than 5 years', value: 5 },
          { label: '5–10 years', value: 3 },
          { label: 'More than 10 years', value: 1 }
        ]
      },
      {
        id: 'airflow',
        question: 'Do you feel random hot/cold spots in the house?',
        options: [
          { label: 'No, airflow is even', value: 5 },
          { label: 'Sometimes in a few rooms', value: 3 },
          { label: 'Yes, frequently', value: 1 }
        ]
      },
      {
        id: 'dust',
        question: 'Does dust accumulate within 48 hours after cleaning?',
        options: [
          { label: 'No, it stays clean', value: 5 },
          { label: 'Some dust returns quickly', value: 3 },
          { label: 'Yes, heavy dust buildup', value: 1 }
        ]
      },
      {
        id: 'noise',
        question: 'Does the system make unusual noises during startup?',
        options: [
          { label: 'No abnormal sounds', value: 5 },
          { label: 'Occasional clicks or whines', value: 3 },
          { label: 'Loud screeches, clunks, or buzzes', value: 1 }
        ]
      }
    ];

    const [answers, setAnswers] = useState({});

    const handleAnswer = (questionId, value) => {
      setAnswers((prev) => ({ ...prev, [questionId]: value }));
    };

    const score = Object.values(answers).reduce((total, score) => total + score, 0);
    const maxScore = questions.length * 5;
    const percentage = Math.round((score / maxScore) * 100);
    const completed = Object.keys(answers).length === questions.length;

    const resultText = () => {
      if (percentage >= 80) return 'Good thermal health, but regular maintenance keeps it that way.';
      if (percentage >= 50) return 'Moderate risk. Some leakage and aging components are starting to show.';
      return 'High Structural Leakage Risk. Immediate action is recommended to avoid costly failures.';
    };

    const resultGrade = () => {
      if (percentage >= 80) return 'A';
      if (percentage >= 60) return 'B';
      if (percentage >= 40) return 'C';
      return 'D';
    };

    return (
      <section id="thermal-score" className="thermal-quiz py-16 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-6">
          <span className="text-blue-900 font-extrabold text-xs uppercase tracking-widest bg-blue-50 border border-blue-100 px-3 py-1 rounded-md">Thermal Score</span>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-3">Home Thermal Health Score</h3>
          <p className="text-slate-500 mt-2">Answer these four quick questions to get a personalized system grade and risk summary.</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2 mb-8">
          {questions.map((question) => (
            <div key={question.id} className="quiz-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="font-semibold text-slate-900 mb-4">{question.question}</p>
              <div className="space-y-3">
                {question.options.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => handleAnswer(question.id, option.value)}
                    className={`w-full text-left rounded-2xl border px-4 py-3 transition-all duration-200 ${answers[question.id] === option.value ? 'border-blue-900 bg-blue-50 text-slate-900 shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-900/50 hover:bg-slate-100'}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {completed && (
          <div className="score-card rounded-3xl border border-blue-900/10 bg-blue-50 p-6 shadow-inner">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="text-sm uppercase tracking-[0.32em] text-blue-900 font-bold">Your System Score</div>
                <div className="mt-3 text-5xl font-black text-slate-900">{score}/{maxScore}</div>
                <div className="text-sm text-slate-600 mt-2">Grade: <span className="font-semibold text-slate-900">{resultGrade()}</span></div>
              </div>
              <div className="rounded-3xl bg-white p-5 border border-slate-200 shadow-sm">
                <div className="text-sm text-slate-500 uppercase tracking-[0.24em]">Assessment</div>
                <div className="mt-2 text-slate-800 font-semibold">{resultText()}</div>
              </div>
            </div>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch gap-3">
              <button
                type="button"
                className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-6 py-3 rounded-2xl shadow-lg"
                onClick={() => {
                  setFormData({ ...formData, service: 'Thermal Health Repair Assessment' });
                  const el = document.getElementById('contact');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                Get a Personalized Quote
              </button>
              <button
                type="button"
                className="w-full sm:w-auto border border-slate-300 bg-white text-slate-700 px-6 py-3 rounded-2xl hover:bg-slate-100"
                onClick={() => setAnswers({})}
              >
                Reset Quiz
              </button>
            </div>
          </div>
        )}
      </section>
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Thank you, ${formData.name}. Your priority HVAC dispatch ticket has been logged for service on your ${formData.service} request.`);
  };

  return (
    <div className={`font-sans text-slate-900 bg-slate-50 w-full min-h-screen antialiased selection:bg-blue-900 selection:text-white theme-${theme}`}>
      
      {/* 1. TOP DYNAMIC INFO BAR */}
      <div className="bg-slate-950 text-white text-xs md:text-sm py-3 px-6 flex flex-col md:flex-row justify-between items-center text-center gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-medium tracking-wide text-slate-300">
            System Dispatch Status: <span className={`font-bold ${liveDemand.color}`}>{liveDemand.level}</span>
          </span>
        </div>
        {/* Weather badge (shows only when we have a reading) */}
        {currentWeather && (
          <div className="weather-badge hidden sm:flex items-center gap-3 text-xs text-slate-100 bg-white/5 px-3 py-1 rounded-full border border-white/10 relative">
            <button
              type="button"
              className="flex items-center gap-2"
              onClick={() => setWeatherOpen((prev) => !prev)}
              aria-expanded={weatherOpen}
            >
              <span className="weather-emoji text-lg">{weatherIconMap(currentWeather.code).icon}</span>
              <div className="leading-none">
                <div className="font-semibold">{formatTemperature(currentWeather.tempC)}</div>
                <div className="text-[11px] text-slate-300">{weatherIconMap(currentWeather.code).label}</div>
              </div>
            </button>
            <button
              type="button"
              className="text-[11px] text-slate-300 underline underline-offset-2"
              onClick={() => setTempUnit((prev) => (prev === 'C' ? 'F' : 'C'))}
            >
              °{tempUnit === 'C' ? 'F' : 'C'}
            </button>

            {weatherOpen && (
              <div className="weather-popup absolute top-full right-0 mt-3 w-56 rounded-3xl bg-slate-950/95 border border-slate-800 p-4 text-left text-slate-100 shadow-2xl backdrop-blur-xl z-50">
                <div className="mb-3 text-xs uppercase tracking-[0.3em] text-slate-400">Weather Details</div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Temperature</span>
                  <span>{formatTemperature(currentWeather.tempC)}</span>
                </div>
                {currentWeather.humidity != null && (
                  <div className="flex justify-between mb-2 text-sm">
                    <span>Humidity</span>
                    <span>{Math.round(currentWeather.humidity)}%</span>
                  </div>
                )}
                {currentWeather.windspeed != null && (
                  <div className="flex justify-between text-sm">
                    <span>Wind</span>
                    <span>{Math.round(currentWeather.windspeed)} km/h</span>
                  </div>
                )}
                <button
                  type="button"
                  className="mt-4 w-full bg-blue-900 hover:bg-blue-950 text-white text-sm py-2 rounded-2xl"
                  onClick={() => setWeatherOpen(false)}
                >
                  Close
                </button>
              </div>
            )}
          </div>
        )}
        <a href="tel:1234567890" className="group bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black py-1.5 px-4 rounded-full text-xs transition-all duration-300 shadow-md flex items-center gap-2 transform hover:scale-105">
          <span>📞 Emergency Dispatch: (123) 456-7890</span>
        </a>
      </div>
      
      {/* 2. PREMIUM NAVIGATION */}
      <nav className="bg-white/90 backdrop-blur-xl shadow-sm sticky top-0 z-50 px-6 py-4 flex justify-between items-center w-full border-b border-slate-100">
        <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
          {/* Logo with clean styling padding and scale transitions */}
          <div className="flex items-center p-1 bg-slate-50 rounded-xl shadow-sm border border-slate-200/60 transition-transform duration-300 hover:scale-105">
            <img 
              src="/ACM_logo.png" 
              alt="Above Comfort Mechanical Logo" 
              className="h-10 md:h-14 w-auto object-contain"
            />
          </div>
          <div className="hidden md:flex space-x-8 font-bold text-xs text-slate-600 uppercase tracking-wider">
            <a href="#calculator" className="hover:text-blue-900 transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-blue-900 after:transition-all">Cost Calculator</a>
            <a href="#services" className="hover:text-blue-900 transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-blue-900 after:transition-all">Services</a>
            <a href="#diagnostics" className="hover:text-blue-900 transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-blue-900 after:transition-all">Hot / Cold Diagnostic</a>
            <a href="#thermal-score" className="hover:text-blue-900 transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-blue-900 after:transition-all">Thermal Health Score</a>
            <a href="#contact" className="hover:text-blue-900 transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-blue-900 after:transition-all">Get Estimate</a>
          </div>
          <a href="#contact" className="bg-blue-900 hover:bg-blue-950 text-white font-extrabold text-sm py-2.5 px-6 rounded-xl transition-all shadow-md hover:shadow-blue-900/20 hover:shadow-lg hover:-translate-y-0.5 transform">
            Book Online
          </a>
        </div>
      </nav>

      {/* 3. HERO IMMERSIVE BANNER WITH COMPONENT GRAPHICS */}
      <header className="hero-section relative text-white py-32 px-6 overflow-hidden">
        {/* Abstract background grid vector image effect */}
        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#f0f0f0_1px,transparent_1px),linear-gradient(to_bottom,#f0f0f0_1px,transparent_1px)] bg-[size:3rem_3rem]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="max-w-6xl mx-auto md:flex items-center justify-between relative z-10 text-left">
          <div className="md:w-7/12 space-y-6">
            <span className="inline-flex items-center gap-2 bg-blue-500/10 text-amber-400 font-bold tracking-widest text-xs uppercase px-4 py-1.5 rounded-full border border-blue-500/30 backdrop-blur-sm">
              ⚡ Certified Professional Mechanical Engineering
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tight">
              Is Your Home Staying <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500">Above Comfort</span> Level?
            </h1>
            <p className="text-lg md:text-xl text-slate-300 max-w-xl font-normal leading-relaxed">
              We engineer indoor environments. From pinpoint structural diagnostics to ultra-high efficiency replacements, ensure your equipment outperforms the season.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
              <a href="#calculator" className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black py-4 px-8 rounded-xl text-md transition-all shadow-xl hover:shadow-orange-500/20 text-center transform hover:-translate-y-1">
                Calculate System Cost
              </a>
              <a href="#contact" className="bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold py-4 px-8 rounded-xl text-md transition-all text-center backdrop-blur-sm">
                Request Diagnostic Dispatch
              </a>
            </div>
          </div>
          
          {/* Polished Floating Product Card Representation */}
          <div className="hidden md:flex md:w-4/12 flex-col space-y-4">
            <div className="border border-white/10 p-6 rounded-2xl bg-slate-900/40 backdrop-blur-md shadow-2xl relative group hover:border-blue-500/40 hover:shadow-blue-500/5 transition-all duration-500 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="absolute top-4 right-4 bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-xs font-mono font-bold tracking-wide">LIVE ACTIVE</div>
              
              {/* Graphic Element representing an AC Air Pattern */}
              <div className="mb-4 flex gap-1">
                <span className="w-1.5 h-6 rounded-full bg-blue-500 animate-pulse"></span>
                <span className="w-1.5 h-8 rounded-full bg-blue-400 animate-pulse [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-5 rounded-full bg-blue-300 animate-pulse [animation-delay:0.4s]"></span>
              </div>

              <h4 className="font-bold text-lg text-white mb-1">True-Guaranteed Diagnostics</h4>
              <p className="text-sm text-slate-300 leading-relaxed">
                We utilize precision localized air-flow and digital monitoring metrics to verify errors before offering options.
              </p>
            </div>
            
            <div className="p-4 bg-slate-950/60 rounded-xl border border-white/5 text-xs flex justify-between items-center text-slate-400 backdrop-blur-sm shadow-sm">
              <span className="flex items-center gap-1"><span className="text-amber-500">🔧</span> NATE Certified Crews</span>
              <span className="flex items-center gap-1"><span className="text-emerald-500">🛡️</span> Fully Insured & Bonded</span>
            </div>
          </div>
        </div>
      </header>

      {/* 4. THE INTERACTIVE HVAC COST CALCULATOR COMPONENT */}
      <section id="calculator" className="py-24 px-6 max-w-6xl mx-auto text-left">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden grid grid-cols-1 md:grid-cols-12 lg:grid-cols-12 items-stretch">
          
          {/* Inputs Panel */}
          <div className="p-6 md:p-10 lg:col-span-7 md:col-span-7 flex flex-col h-full space-y-6">
            <div>
              <span className="text-blue-900 font-bold text-xs uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-md">Smart Tool</span>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">Instant Project Cost Estimator</h2>
              <p className="text-slate-500 mt-1">Adjust parameters below to dynamically configure your mechanical installation variables.</p>
            </div>

            {/* Input Slider with customized visual track layout */}
            <div className="space-y-4 flex-1 overflow-auto pr-2">
              <div className="flex justify-between items-center font-bold text-sm">
                <label className="text-slate-700 uppercase tracking-wide text-xs">Property Footprint Size</label>
                <span className="text-blue-900 bg-blue-50 border border-blue-100 px-3 py-1 rounded-xl font-mono text-base shadow-sm">{sqFt.toLocaleString()} Sq. Ft.</span>
              </div>
              <div className="relative pt-1">
                <input 
                  type="range" min="800" max="5000" step="100" value={sqFt}
                  className="w-full h-2.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-900 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                  onChange={(e) => setSqFt(Number(e.target.value))}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 font-mono">
                <span>800 sq ft</span>
                <span>5,000 sq ft</span>
              </div>

              {/* System Tonnage Sizing Assistant */}
              <div className="tonnage-widget mt-4 rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-amber-500 font-semibold text-[11px] uppercase tracking-[0.32em] mb-2">Sizing Assistant</p>
                    <h3 className="text-xl font-extrabold text-slate-900">{getSizingRecommendation(sqFt).label}</h3>
                    <p className="mt-2 text-sm text-slate-500 leading-relaxed">{getSizingRecommendation(sqFt).description}</p>
                  </div>
                  <div className="text-4xl rounded-3xl bg-white/90 border border-slate-200 p-4 shadow-sm text-center text-slate-900">
                    {getSizingRecommendation(sqFt).icon}
                  </div>
                </div>
                <div className="tonnage-bar relative mt-5 h-16 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                  <div className="tonnage-level absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-blue-900 to-sky-500" style={{ width: `${getSizingRecommendation(sqFt).width}%` }} />
                  <div className="absolute inset-0 flex items-center justify-between px-5 text-sm font-semibold text-slate-700">
                    <span className="tonnage-label">Compact</span>
                    <span className="tonnage-label tonnage-label-strong">Built for true comfort</span>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-600">
                  <div className={`tonnage-pill ${sqFt <= 1500 ? 'active-pill' : ''}`}>800–1,500 sq ft</div>
                  <div className={`tonnage-pill ${sqFt > 1500 && sqFt <= 2500 ? 'active-pill' : ''}`}>1,500–2,500 sq ft</div>
                  <div className={`tonnage-pill ${sqFt > 2500 ? 'active-pill' : ''}`}>2,500+ sq ft</div>
                </div>
              </div>
            </div>

            {/* Selector Grid with styled card active states */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'ac-only', label: 'AC Only Cooling', desc: 'Standard exterior condenser' },
                { id: 'heatpump', label: 'Heat Pump System', desc: 'All-season electric setup' },
                { id: 'premium-hvac', label: 'Premium Dual Fuel', desc: 'Variable speed inverter' }
              ].map((sys) => (
                <button
                  key={sys.id} type="button"
                  onClick={() => setSystemType(sys.id)}
                  className={`p-5 rounded-2xl text-left border-2 transition-all duration-300 transform active:scale-98 ${systemType === sys.id ? 'border-blue-900 bg-blue-50/40 shadow-md ring-4 ring-blue-900/5' : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/50'}`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 text-sm ${systemType === sys.id ? 'bg-blue-900 text-white' : 'bg-slate-200 text-slate-600'}`}>
                    {sys.id === 'ac-only' ? '❄️' : sys.id === 'heatpump' ? '☀️' : '🔥'}
                  </div>
                  <p className="font-bold text-sm text-slate-900">{sys.label}</p>
                  <p className="text-xs text-slate-500 mt-1 leading-normal">{sys.desc}</p>
                </button>
              ))}
            </div>

            {/* Efficiency Option Cards styling */}
            <div className="space-y-3">
              <label className="block text-slate-700 font-bold uppercase tracking-wide text-xs">Efficiency Tier Target</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'standard', title: '14-16 SEER2', cost: 'Base Budget' },
                  { id: 'high', title: '17-20 SEER2', cost: '+35% Utility Savings' },
                  { id: 'ultra', title: '21+ SEER2 Inverter', cost: 'Max Rebates Locked' }
                ].map((eff) => (
                  <label 
                    key={eff.id}
                    className={`p-4 rounded-xl border-2 flex items-start space-x-3 cursor-pointer transition-all duration-300 ${efficiency === eff.id ? 'border-amber-500 bg-amber-50/20 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                  >
                    <input 
                      type="radio" name="efficiency" checked={efficiency === eff.id}
                      onChange={() => setEfficiency(eff.id)}
                      className="mt-1 h-4 w-4 accent-amber-600 cursor-pointer"
                    />
                    <div>
                      <p className="font-bold text-sm text-slate-900">{eff.title}</p>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">{eff.cost}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Results Dynamic Showcase Display Panel */}
          <div className="bg-slate-950 lg:col-span-6 xl:col-span-5 md:col-span-5 p-6 md:p-10 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:12px_12px]"></div>
            <div className="absolute -bottom-20 -right-20 w-60 h-60 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>
            
            <div className="relative z-10 space-y-6 flex-1">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-amber-300 text-[11px] uppercase tracking-[0.35em] font-semibold">Estimated Range</span>
              <div className="rounded-[2rem] border border-white/10 bg-slate-950/95 p-6 shadow-2xl shadow-slate-950/30">
                <div className="flex flex-wrap gap-3 items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-[0.32em] text-slate-400 font-semibold">Project Valuation Target</div>
                    <div className="mt-3 text-sm text-slate-300 max-w-xl">Your current scope estimate, blended from property size, efficiency tier, and equipment class.</div>
                  </div>
                  <div className="rounded-full bg-white/5 px-4 py-2 text-[11px] uppercase tracking-[0.32em] text-slate-300 border border-white/10">Value Band</div>
                </div>

                <div className="mt-6 grid gap-4 justify-center lg:grid-cols-[1fr]">
                  <div className="w-full max-w-[26rem] rounded-[2rem] bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 border border-white/10 p-6 md:p-8 shadow-[0_36px_72px_-45px_rgba(15,23,42,0.85)]">
                    <div className="text-[11px] uppercase tracking-[0.4em] text-slate-500 font-semibold">Minimum</div>
                    <div className="mt-4 text-4xl md:text-5xl lg:text-6xl font-black text-white font-mono tracking-tight">${calculatedPrice.min.toLocaleString()}</div>
                    <div className="mt-3 text-sm md:text-base text-slate-400">Base engineered estimate</div>
                  </div>
                  <div className="flex items-center justify-center">
                    <span className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm uppercase tracking-[0.35em] text-slate-300 font-semibold">to</span>
                  </div>
                  <div className="w-full max-w-[26rem] rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 border border-white/10 p-6 md:p-8 shadow-[0_36px_72px_-45px_rgba(15,23,42,0.85)]">
                    <div className="text-[11px] uppercase tracking-[0.4em] text-slate-500 font-semibold">Maximum</div>
                    <div className="mt-4 text-4xl md:text-5xl lg:text-6xl font-black text-white font-mono tracking-tight">${calculatedPrice.max.toLocaleString()}</div>
                    <div className="mt-3 text-sm md:text-base text-slate-400">Premium performance scope</div>
                  </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4 text-slate-300">
                    <div className="text-[11px] uppercase tracking-[0.32em] text-slate-400 font-semibold">What’s included</div>
                    <p className="mt-3 text-sm leading-relaxed">Design, permit coordination, commissioning, and workflow-ready installation planning.</p>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/5 p-4 text-slate-300">
                    <div className="text-[11px] uppercase tracking-[0.32em] text-slate-400 font-semibold">What’s assured</div>
                    <p className="mt-3 text-sm leading-relaxed">Transparent pricing bands, field-verified scope, and zero surprise contingency control.</p>
                  </div>
                </div>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
                *Estimated range is based on your selected system type and efficiency tier. Final quote is confirmed after onsite structural review, permit plans, and equipment layout validation.
              </p>
            </div>

            <div className="relative z-10 pt-12 lg:pt-0 space-y-4">
              <div className="p-4 bg-white/5 rounded-xl border border-white/10 text-xs text-slate-300 space-y-2 shadow-sm">
                <p className="flex items-center gap-1.5"><span className="text-emerald-400">✔</span> Federal Inflation Reduction Act (IRA) Rebates Applicable</p>
                <p className="flex items-center gap-1.5"><span className="text-emerald-400">✔</span> Includes Comprehensive 10-Year Part Warranties</p>
              </div>
              <a href="#contact" className="block text-center w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black py-4 px-6 rounded-xl transition-all shadow-lg hover:shadow-amber-500/10 transform hover:-translate-y-0.5">
                Lock In This Estimate Value
              </a>
            </div>
          </div>

        </div>
      </section>

      {/* 5. SERVICES SECTION WITH HIGH-END MODERN INLINE SVG VECTOR ICONS */}
      <section id="services" className="py-24 px-6 max-w-6xl mx-auto text-left">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="text-blue-900 font-extrabold text-xs uppercase tracking-widest bg-blue-50 border border-blue-100 px-3 py-1 rounded-md">Capabilities</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mt-3">Elite System Architectures</h2>
          <div className="h-1 w-12 bg-amber-500 mx-auto mt-4 rounded-full"></div>
          <p className="text-slate-500 mt-3 text-lg">Deploying advanced thermal management configurations across your property line.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { 
              title: "AC Repair & Diagnostics", 
              desc: "System blowing warm air or displaying compressor performance collapse? We issue pinpoint computational diagnostic scans across major design architectures.", 
              icon: (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
              )
            },
            { 
              title: "System Installations", 
              desc: "Flawless structural integrations of modern variable-capacity condenser assemblies, structural split heat pumps, and premium ventilation channels.", 
              icon: (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                </svg>
              )
            },
            { 
              title: "Preventative Tune-ups", 
              desc: "Advanced multi-point mechanical system stress profiling that reduces unexpected structural failures and maintains strict energy efficiency minimums.", 
              icon: (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
                </svg>
              )
            }
          ].map((service, idx) => (
            <div key={idx} className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:border-blue-900/20 hover:shadow-xl transition-all duration-300 group transform hover:-translate-y-1">
              {/* Icon component box with precise color shifting states */}
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-900 border border-blue-100/40 flex items-center justify-center mb-6 group-hover:bg-blue-900 group-hover:text-white group-hover:border-blue-900 transition-all duration-300 shadow-sm">
                {service.icon}
              </div>
              <h3 className="text-xl font-bold mb-3 text-slate-900 group-hover:text-blue-900 transition-colors duration-300">{service.title}</h3>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">{service.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5.5. COMMERCIAL CONTINUITY GUARANTEE SECTION */}
      <section id="continuity" className="py-24 px-6 max-w-6xl mx-auto text-left">
        <div className="rounded-[3rem] overflow-hidden bg-slate-950 text-white shadow-[0_30px_80px_rgba(15,23,42,0.35)]">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] items-center p-8 md:p-12">
            <div>
              <span className="inline-flex items-center rounded-full bg-amber-400/15 text-amber-300 px-3 py-1 text-[11px] uppercase tracking-[0.32em] font-semibold">Continuity Protocol</span>
              <h2 className="mt-4 text-3xl md:text-4xl font-extrabold tracking-tight">Zero-Downtime Commercial Continuity Guarantee</h2>
              <p className="mt-4 text-slate-300 text-base leading-relaxed max-w-2xl">For mission-critical environments — server rooms, medical offices, restaurants, and hospitality venues — every system changeout is planned around uninterrupted operations. Our premium commercial teams deploy rolling spot-coolers and continuity staging so your staff, inventory, and equipment stay stable the entire time.</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-amber-400 text-slate-950 font-black text-lg">1</div>
                  <h3 className="mt-4 text-lg font-bold text-white">Pre-Deployment Planning</h3>
                  <p className="mt-2 text-sm text-slate-300">Site staging includes floor-protective barriers, equipment fallback maps, and our commercial priority checklist.</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-emerald-400 text-slate-950 font-black text-lg">2</div>
                  <h3 className="mt-4 text-lg font-bold text-white">Rolling Spot-Cooler Support</h3>
                  <p className="mt-2 text-sm text-slate-300">We install temporary spot cooling to keep conditioned spaces operational while the primary system is offline.</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-sky-400 text-slate-950 font-black text-lg">3</div>
                  <h3 className="mt-4 text-lg font-bold text-white">Action & Recovery Reporting</h3>
                  <p className="mt-2 text-sm text-slate-300">You receive continuous operational status updates, handoff timelines, and a completion report guaranteed to keep your facility compliant.</p>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap gap-4 items-center">
                <a href="#contact" className="inline-flex items-center justify-center rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-400/20 hover:bg-amber-300 transition">Secure Commercial Continuity</a>
                <span className="text-sm text-slate-400">Designed specifically for high-risk infrastructure and peace-of-mind operations.</span>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-800 p-8 shadow-inner">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl"></div>
              <div className="absolute -left-10 bottom-8 h-36 w-36 rounded-full bg-amber-400/10 blur-3xl"></div>
              <div className="relative z-10 space-y-6">
                <div className="rounded-3xl bg-white/5 p-5 border border-white/10">
                  <p className="text-[11px] uppercase tracking-[0.35em] text-amber-200 font-semibold">Critical Environment</p>
                  <h3 className="mt-3 text-2xl font-bold text-white">Server Room Safe-Swap</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">Our continuity crews maintain air delivery during HVAC changeouts so data centers never lose their tight tolerance conditioning.</p>
                </div>
                <div className="space-y-4">
                  {[
                    { title: 'Medical Suite Stability', label: '24/7 sterile environment monitoring' },
                    { title: 'Restaurant Comfort Continuity', label: 'Kitchen and dining temperatures locked during swap' },
                    { title: 'Retail / Warehouse Uptime', label: 'Inventory-safe staging and system switchovers' },
                  ].map((item, idx) => (
                    <div key={idx} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                      <div className="flex items-start gap-3">
                        <div className="min-w-[2rem] h-10 rounded-2xl bg-blue-900/80 text-amber-300 flex items-center justify-center font-bold">{idx + 1}</div>
                        <div>
                          <p className="font-semibold text-white">{item.title}</p>
                          <p className="text-sm text-slate-300 mt-1">{item.label}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

        {/* 5.5. BEFORE / AFTER AIR QUALITY SLIDER */}
        <BeforeAfterSlider />
        {/* 5.6 INTERACTIVE SYSTEM MAPPING */}
        <InteractiveMap />
        {/* 5.7 SYMPTOM SOUNDBOARD TOOL */}
        <SymptomSoundboard />
        {/* 5.8 THERMAL HEALTH SCORE QUIZ */}
        <ThermalHealthQuiz />

      {/* 6. WHY CHOOSE US & OVERHAULED REVIEW CAROUSEL UI */}
      <section id="why-us" className="bg-slate-900 text-white py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px]"></div>
        
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16 items-center text-left relative z-10">
          <div className="lg:col-span-6 space-y-6">
            <span className="text-amber-400 font-bold text-xs tracking-widest uppercase bg-white/5 border border-white/10 px-3 py-1 rounded-lg">The Above Comfort Code</span>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">Why Property Owners Trust Above Comfort Mechanical</h2>
            <p className="text-slate-400">We reject sloppy installations. Our teams maintain technical code standards on every single service call.</p>
            
            <div className="space-y-5 pt-2">
              {[
                { label: "Licensed & Fully Insured Protection", text: "Comprehensive corporate coverage structures that protect property line value perfectly." },
                { label: "Itemized Variable Invoicing", text: "You verify clear, detailed component cost structures before field technicians strike a wrench." },
                { label: "Master HVAC Technicians", text: "Continuous product loop education testing across modern heat management setups." }
              ].map((item, idx) => (
                <div key={idx} className="flex items-start space-x-3.5">
                  <div className="w-6 h-6 mt-0.5 rounded-full bg-blue-900/80 flex items-center justify-center shrink-0 text-amber-400 text-xs font-bold border border-blue-700/50">✓</div>
                  <p className="text-slate-300 text-sm sm:text-base"><strong className="text-white block font-semibold mb-0.5">{item.label}</strong> {item.text}</p>
                </div>
              ))}
            </div>
          </div>
          
          {/* HIGHLY STYLED CAROUSEL PANEL */}
          <div className="lg:col-span-6 w-full">
            <div className="bg-slate-950 p-8 md:p-10 rounded-3xl border border-white/10 relative shadow-2xl min-h-[340px] flex flex-col justify-between transition-all duration-500 hover:border-white/20">
              <div className="absolute top-6 right-8 text-7xl text-blue-900/30 select-none font-serif font-black leading-none">“</div>
              
              {/* Dynamic Review Transition Container */}
              <div className="space-y-4">
                <div className="flex gap-1 text-amber-400 text-xs tracking-wider uppercase font-mono font-bold bg-white/5 w-fit px-2.5 py-1 rounded-md border border-white/5">
                  ⭐⭐⭐⭐⭐ Verified Review
                </div>
                <p className="italic text-slate-100 text-base sm:text-lg leading-relaxed min-h-[100px]">
                  "{reviews[currentReview].quote}"
                </p>
              </div>

              <div className="border-t border-white/5 pt-6 flex items-center justify-between mt-6">
                <div className="flex items-center space-x-3">
                  {/* Styled Avatar Placeholder Initial */}
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-400 via-orange-400 to-amber-500 font-black text-slate-950 flex items-center justify-center shadow-md text-base border border-amber-300/20">
                    {reviews[currentReview].initial}
                  </div>
                  <div>
                    <p className="font-bold text-white text-sm">{reviews[currentReview].name}</p>
                    <p className="text-xs text-slate-400 font-medium">{reviews[currentReview].role}</p>
                  </div>
                </div>

                {/* Carousel Progress Dot Links */}
                <div className="flex space-x-2">
                  {reviews.map((_, idx) => (
                    <button
                      key={idx} type="button"
                      onClick={() => setCurrentReview(idx)}
                      className={`h-2 rounded-full transition-all duration-300 focus:outline-none ${currentReview === idx ? 'w-6 bg-amber-400' : 'w-2 bg-white/20 hover:bg-white/40'}`}
                      aria-label={`Go to review slide ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. PREMIUM STYLED INTERACTIVE ESTIMATE FORM */}
      <section id="contact" className="py-24 px-6 max-w-4xl mx-auto text-left">
        <div className="bg-white p-8 md:p-14 rounded-3xl shadow-xl border border-slate-100 relative overflow-hidden">
          {/* Subtle colored brand strip at top of card */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-900 via-amber-500 to-blue-950"></div>
          
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-blue-900 font-bold text-xs uppercase tracking-widest bg-blue-50 border border-blue-100 px-3 py-1 rounded-md">Priority Queue</span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">Request an Onsite System Evaluation</h2>
            <p className="text-slate-500 mt-2">Log your technical metrics into our field system queues below for immediate routing.</p>
          </div>

          <div className="transparency-module mb-10 rounded-[2rem] border border-slate-200 bg-slate-50/95 p-6 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
              <div className="min-w-0">
                <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-700 px-3 py-1 text-[11px] uppercase tracking-[0.28em] font-semibold">While We're En Route</span>
                <h3 className="mt-4 text-2xl font-extrabold text-slate-900">Complete arrival transparency, before the truck pulls in.</h3>
                <p className="mt-3 text-sm text-slate-500 max-w-2xl">Our digital dispatch system removes the guesswork from scheduling. Every request is converted into a transparent, experience-led arrival pipeline.</p>
              </div>
              <div className="hidden lg:block flex-1 h-px bg-slate-200" />
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="step-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="step-marker">1</div>
                <h4 className="mt-3 text-lg font-bold text-slate-900">Bio + Photo Delivered</h4>
                <p className="mt-2 text-sm text-slate-500">Receive your technician’s photo, credentials and service profile directly to your phone before arrival.</p>
              </div>
              <div className="step-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="step-marker">2</div>
                <h4 className="mt-3 text-lg font-bold text-slate-900">Live GPS Truck Tracker</h4>
                <p className="mt-2 text-sm text-slate-500">A real-time tracking link activates the moment the truck rolls, so you know the exact arrival path.</p>
              </div>
              <div className="step-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="step-marker">3</div>
                <h4 className="mt-3 text-lg font-bold text-slate-900">20-Point Digital Checklist</h4>
                <p className="mt-2 text-sm text-slate-500">Your inspection sheet and safety checklist are emailed immediately when the tech reaches your site.</p>
              </div>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Full Name</label>
                <input 
                  type="text" required 
                  className="w-full p-4 border rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-900/5 focus:border-blue-900 transition-all text-sm font-medium placeholder-slate-400 shadow-inner"
                  placeholder="John Doe"
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Direct Callback Phone Line</label>
                <input 
                  type="tel" required 
                  className="w-full p-4 border rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-900/5 focus:border-blue-900 transition-all text-sm font-medium placeholder-slate-400 shadow-inner"
                  placeholder="(555) 000-0000"
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Primary Mechanical Scope Target</label>
              <div className="relative">
                <select 
                  className="w-full p-4 border rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-900/5 focus:border-blue-900 transition-all text-sm font-bold text-slate-800 appearance-none shadow-inner cursor-pointer"
                  onChange={(e) => setFormData({...formData, service: e.target.value})}
                >
                  <option value="AC Repair">AC Repair & Diagnostic Verification Scan</option>
                  <option value="New System Installation">New High-Efficiency Full System Installation</option>
                  <option value="Maintenance / Tune-up">Comprehensive Preventative System Tune-Up</option>
                  <option value="Heating Service">Heating Infrastructure Repair & Calibration</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
                  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Operational Context & Symptoms</label>
              <textarea 
                rows="4" 
                className="w-full p-4 border rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-900/5 focus:border-blue-900 transition-all text-sm font-medium placeholder-slate-400 shadow-inner"
                placeholder="Please describe equipment errors, age of system, thermostat error codes, or weird operating noises..."
                onChange={(e) => setFormData({...formData, message: e.target.value})}
              ></textarea>
            </div>
            <button type="submit" className="w-full bg-blue-900 hover:bg-blue-950 text-white font-black py-4 px-6 rounded-xl text-md tracking-wider transition-all shadow-md hover:shadow-xl hover:shadow-blue-900/10 transform hover:-translate-y-0.5 active:translate-y-0">
              Submit Request to Dispatch System
            </button>
          </form>
        </div>
      </section>

      {/* 8. FOOTER ARCHITECTURE */}
      <footer className="bg-slate-950 text-slate-400 py-16 px-6 border-t border-slate-900 text-left w-full relative">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center space-y-8 md:space-y-0">
          <div className="space-y-4">
            <div className="text-xl font-black text-white tracking-tight">ABOVE COMFORT MECHANICAL</div>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">Providing high-performance climate infrastructure management and structural safety solutions across regional systems.</p>
          </div>
          <div className="space-y-1.5 text-sm text-left md:text-right font-medium">
            <p className="text-slate-200">📍 Serving Your Regional Metro Footprint</p>
            <p className="text-slate-200">🕒 Regular Hours: Mon - Sat (7:00 AM - 7:00 PM)</p>
            <p className="text-amber-400 font-bold">走 Critical Outage Service: Available 24 Hours / 7 Days</p>
            <p className="pt-6 text-xs text-slate-600 font-mono">&copy; {new Date().getFullYear()} Above Comfort Mechanical. All rights secure.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}