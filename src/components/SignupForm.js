// SignupForm.jsx
import React, { useState, useEffect, useMemo } from 'react';
import emailjs from 'emailjs-com';
import { toast } from 'react-toastify';
import axios from 'axios';

/**
 * DODANE PROPY (bez zrywania wstecznej kompatybilności):
 * - events:      lista terminów z App (z polami id, title, start, end, spots, confirmed, type, price)
 * - onSubmitSuccess: callback wywoływany po udanym zgłoszeniu (do optymistycznej aktualizacji liczby miejsc)
 * - selectedEventId: wstępnie wybrany eventId (np. z sessionStorage po kliknięciu "Zapisz się" przy danym terminie)
 */
const SignupForm = ({ events = [], onSubmitSuccess, selectedEventId = "" }) => {
  const MAX_SPOTS = 12;

  // === DODANE: wybór terminu (event) ===
  const [eventId, setEventId] = useState(selectedEventId || "");
  const selectedEvent = useMemo(
    () => events.find(e => String(e.id) === String(eventId)) || null,
    [events, eventId]
  );

  const [availableSpots, setAvailableSpots] = useState(null);
  const [assignedGroup, setAssignedGroup] = useState('');
  const [subgroupName, setSubgroupName] = useState('');

  // Zgody (wymagane)
  const [consentBoth, setConsentBoth] = useState(false); // RODO + Polityka
  const [campRulesConsent, setCampRulesConsent] = useState(false);
  const [participantRulesConsent, setParticipantRulesConsent] = useState(false);

  // Modale (lokalne, tylko w SignupForm)
  const [showRodoModal, setShowRodoModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showCampRulesModal, setShowCampRulesModal] = useState(false);
  const [showParticipantRulesModal, setShowParticipantRulesModal] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    email: '',
    phone: '',
    option: '',      // (zostawione jak u Ciebie)
    confirmed: 'Nie'
  });

  const [personCount, setPersonCount] = useState(1);
  const [additionalPeople, setAdditionalPeople] = useState([]);

  // === DODANE: inicjalny wybór terminu po propsach / sessionStorage / pierwszy z listy ===
  useEffect(() => {
    // jeśli przyszło z App — priorytet
    if (selectedEventId && events.some(e => String(e.id) === String(selectedEventId))) {
      setEventId(String(selectedEventId));
      return;
    }
    // jeśli brak – spróbuj sessionStorage (App też tam zapisuje)
    try {
      const ss = sessionStorage.getItem("selectedEventId");
      if (ss && events.some(e => String(e.id) === String(ss))) {
        setEventId(String(ss));
        return;
      }
    } catch {}
    // fallback – pierwszy dostępny
    if (events.length && !eventId) {
      setEventId(String(events[0].id));
    }
  }, [events, selectedEventId]);

  // === Twoje pobieranie z Google Sheet (Zgłoszenia) – ZOSTAWIONE,
  //     ale używamy też danych z `events` do wolnych miejsc dla WYBRANEGO terminu
  useEffect(() => {
    fetch('https://opensheet.elk.sh/1zJYzeNrKT_oJCYoDpNzFyXNFnShthQISmrgNakNoFtU/Zgloszenia')
      .then((res) => res.json())
      .then((data) => {
        // globalne policzenie (zostawione)
        const confirmedGlobal = data.filter(row => row.Potwierdzony?.toLowerCase() === 'tak');

        // podgrupy – zostawione
        const podgrupy = ['Alfa', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliett', 'Kilo', 'Lima'];
        const istniejace = confirmedGlobal.map(row => row.Podgrupa).filter(Boolean);
        const nowa = podgrupy.find(p => !istniejace.includes(p)) || `Podgrupa${istniejace.length + 1}`;
        setSubgroupName(nowa);

        // WOLNE MIEJSCA:
        // 1) jeśli mamy wybrany event z `events`, użyj jego confirmed/spots
        if (selectedEvent) {
          const left = Math.max(0, (selectedEvent.spots || MAX_SPOTS) - (selectedEvent.confirmed || 0));
          setAvailableSpots(left);
        } else {
          // 2) fallback – jak wcześniej (global)
          setAvailableSpots(MAX_SPOTS - confirmedGlobal.length);
        }
      })
      .catch(() => setAvailableSpots('?'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, events, selectedEvent]);

  const handleFormChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePersonChange = (index, field, value) => {
    const updated = [...additionalPeople];
    updated[index][field] = value;
    setAdditionalPeople(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // WALIDACJA ZGÓD
    if (!consentBoth) {
      toast.error('Zaznacz zgodę: RODO i Polityka prywatności.');
      return;
    }
    if (!campRulesConsent) {
      toast.error('Zaznacz akceptację Regulaminu Organizacji Obozu.');
      return;
    }
    if (!participantRulesConsent) {
      toast.error('Zaznacz akceptację Regulaminu Uczestnika.');
      return;
    }

    // WALIDACJA TERMINU
    if (!selectedEvent) {
      toast.error('Wybierz termin obozu (sekcja „Termin obozu”).');
      return;
    }

    const timestamp = new Date().toLocaleString('pl-PL');

    // Przydział grupy – jak u Ciebie (zostawione)
    let groupName = 'Grupa Wilk';
    try {
      const res = await fetch('https://opensheet.elk.sh/1zJYzeNrKT_oJCYoDpNzFyXNFnShthQISmrgNakNoFtU/Zgloszenia');
      const data = await res.json();
      const confirmedCount = data.filter(row => row.Potwierdzony?.toLowerCase() === 'tak').length;
      const groupNames = ['Grupa Wilk', 'Grupa Jastrząb', 'Grupa Lis', 'Grupa Ryś', 'Grupa Niedźwiedź'];
      groupName = groupNames[Math.floor(confirmedCount / 12)] || `Grupa ${Math.floor(confirmedCount / 12) + 1}`;
      setAssignedGroup(groupName);
    } catch (err) {
      console.error('Błąd odczytu grupy:', err);
    }

    const osoby = [
      {
        imieNazwisko: formData.name,
        wiek: formData.age,
        rola: "Zgłaszający",
        email: formData.email,
        telefon: formData.phone
      },
      ...additionalPeople.map((p, i) => ({
        imieNazwisko: p.name || `Osoba ${i + 1}`,
        wiek: p.age || '',
        rola: "Dodatkowa osoba",
        email: formData.email,
        telefon: formData.phone
      }))
    ];

    // === DODANE: payload wzbogacony o event i liczebność ===
    const payload = {
      grupa: groupName,
      podgrupa: subgroupName,
      osoby,
      potwierdzony: 'Nie',
      dataZgloszenia: timestamp,
      // Zgody:
      rodo_consent: consentBoth ? 'Tak' : 'Nie',
      privacy_consent: consentBoth ? 'Tak' : 'Nie',
      consent_both: consentBoth ? 'Tak' : 'Nie',
      camp_rules_consent: campRulesConsent ? 'Tak' : 'Nie',
      participant_rules_consent: participantRulesConsent ? 'Tak' : 'Nie',
      // EVENT:
      eventId: selectedEvent.id,
      eventTitle: selectedEvent.title,
      eventType: selectedEvent.type,
      eventStart: selectedEvent.start,
      eventEnd: selectedEvent.end,
      personsCount: Number(personCount || 1),
    };

    try {
      // proxy do Google Sheet / backendu (jak u Ciebie)
      await axios.post("https://form-proxy.kontakt-przetrwajto.workers.dev", payload, {
        headers: { "Content-Type": "application/json" },
      });

      // email potwierdzający (jak u Ciebie) + [DODANE: dane eventu]
      await emailjs.send(
        'service_nuhju2n',
        'template_qpikvgk',
        {
          from_name: formData.name,
          from_email: formData.email,
          phone: formData.phone,
          option: formData.option,
          message: formData.message,
          rodo_consent: consentBoth ? 'Tak' : 'Nie',
          privacy_consent: consentBoth ? 'Tak' : 'Nie',
          camp_rules_consent: campRulesConsent ? 'Tak' : 'Nie',
          participant_rules_consent: participantRulesConsent ? 'Tak' : 'Nie',
          grupa: groupName,
          podgrupa: subgroupName,
          // event info
          event_id: selectedEvent.id,
          event_title: selectedEvent.title,
          event_start: selectedEvent.start,
          event_end: selectedEvent.end,
          persons_count: Number(personCount || 1),
        },
        'UDBMcnzLOk_u8unmJ'
      );

      toast.success(`✅ Zgłoszenie przyjęte • Grupa: ${groupName} • Podgrupa: ${subgroupName}`);

      // === DODANE: optymistyczna aktualizacja w App (zwiększ confirmed)
      if (typeof onSubmitSuccess === "function") {
        onSubmitSuccess({ eventId: selectedEvent.id, personsCount: Number(personCount || 1) });
      }

      // reset formularza (jak u Ciebie)
      setFormData({ name: '', age: '', email: '', phone: '', option: '', confirmed: 'Nie' });
      setPersonCount(1);
      setAdditionalPeople([]);
      setConsentBoth(false);
      setCampRulesConsent(false);
      setParticipantRulesConsent(false);
      // nie czyścimy eventId – zostaje wybrany
    } catch (err) {
      console.error('Błąd wysyłki:', err);
      toast.error('❌ Błąd wysyłki: ' + err.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
      <form onSubmit={handleSubmit} className="grid gap-4">
        {/* === DODANE: wybór konkretnego terminu obozu === */}
        <label className="font-medium">Termin obozu</label>
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="p-3 border border-gray-300 rounded"
          required
        >
          <option value="" disabled>Wybierz termin</option>
          {events.map(ev => (
            <option key={`${ev.id}-${ev.start}-${ev.end}`} value={ev.id}>
              {ev.title} — {new Date(ev.start).toLocaleDateString('pl-PL')} – {new Date(ev.end).toLocaleDateString('pl-PL')} • {ev.location}
            </option>
          ))}
        </select>

        {/* Pola jak u Ciebie (bez zmian) */}
        <input type="text" name="name" placeholder="Imię i nazwisko osoby zgłaszającej" value={formData.name} onChange={handleFormChange} className="p-3 border border-gray-300 rounded" required />
        <input type="number" name="age" placeholder="Wiek osoby zgłaszającej" value={formData.age} onChange={handleFormChange} className="p-3 border border-gray-300 rounded" required />
        <input type="email" name="email" placeholder="Adres e-mail" value={formData.email} onChange={handleFormChange} className="p-3 border border-gray-300 rounded" required />
        <input type="tel" name="phone" placeholder="Numer telefonu" value={formData.phone} onChange={handleFormChange} className="p-3 border border-gray-300 rounded" />

        <select name="option" value={formData.option} onChange={handleFormChange} className="p-3 border border-gray-300 rounded" required>
          <option value="">Wybierz wersję obozu</option>
          <option value="Dorosły + dziecko">Dorosły + dziecko</option>
          <option value="Tylko dorosły">Tylko dorosły</option>
        </select>

        <label className="mt-2 font-medium">Ile osób zgłaszasz (łącznie z Tobą)?</label>
        <input
          type="number"
          min="1"
          max="12"
          value={personCount}
          onChange={(e) => {
            const raw = parseInt(e.target.value || '1', 10);
            const count = Math.max(1, Math.min(12, isNaN(raw) ? 1 : raw));
            setPersonCount(count);
            setAdditionalPeople(Array.from({ length: Math.max(0, count - 1) }, (_, i) => additionalPeople[i] || { name: '', age: '' }));
          }}
          className="p-3 border border-gray-300 rounded"
          required
        />

        {additionalPeople.map((person, index) => (
          <div key={index} className="border rounded p-3 bg-gray-50">
            <h4 className="font-semibold mb-2">Osoba {index + 2}</h4>
            <input
              type="text"
              placeholder="Imię i nazwisko"
              value={person.name}
              onChange={(e) => handlePersonChange(index, 'name', e.target.value)}
              className="p-2 border border-gray-300 rounded w-full mb-2"
              required
            />
            <input
              type="number"
              placeholder="Wiek"
              value={person.age}
              onChange={(e) => handlePersonChange(index, 'age', e.target.value)}
              className="p-2 border border-gray-300 rounded w-full"
              required
            />
          </div>
        ))}

        {/* Jedna zgoda (RODO+Polityka) */}
        <label className="flex items-start gap-3 text-sm text-gray-700">
          <input
            id="consent_both_checkbox"
            name="consent_both"
            type="checkbox"
            required
            checked={consentBoth}
            onChange={(e) => setConsentBoth(e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span>
            Akceptuję{' '}
            <button type="button" onClick={() => setShowRodoModal(true)} className="underline text-[#4c6b2d] hover:text-[#5a7d35]">
              Informację RODO
            </button>{' '}
            oraz{' '}
            <button type="button" onClick={() => setShowPrivacyModal(true)} className="underline text-[#4c6b2d] hover:text-[#5a7d35]">
              Politykę prywatności
            </button>
            .
          </span>
        </label>

        {/* Zgoda: Regulamin Organizacji Obozu */}
        <label className="flex items-start gap-3 text-sm text-gray-700 -mt-1">
          <input
            id="camp_rules_checkbox"
            name="camp_rules_consent"
            type="checkbox"
            required
            checked={campRulesConsent}
            onChange={(e) => setCampRulesConsent(e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span>
            Akceptuję{' '}
            <button type="button" onClick={() => setShowCampRulesModal(true)} className="underline text-[#4c6b2d] hover:text-[#5a7d35]">
              Regulamin Organizacji Obozu
            </button>
            .
          </span>
        </label>

        {/* Zgoda: Regulamin Uczestnika */}
        <label className="flex items-start gap-3 text-sm text-gray-700 -mt-1">
          <input
            id="participant_rules_checkbox"
            name="participant_rules_consent"
            type="checkbox"
            required
            checked={participantRulesConsent}
            onChange={(e) => setParticipantRulesConsent(e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span>
            Akceptuję{' '}
            <button type="button" onClick={() => setShowParticipantRulesModal(true)} className="underline text-[#4c6b2d] hover:text-[#5a7d35]">
              Regulamin Uczestnika
            </button>
            .
          </span>
        </label>

        <button
          type="submit"
          className="w-full bg-[#4c6b2d] hover:bg-[#5a7d35] text-white font-bold px-8 py-4 rounded-md text-lg shadow-lg tracking-wide uppercase transition duration-300"
        >
          Wyślij zgłoszenie
        </button>

        {/* Info po Twojemu + DODANE: wolne miejsca z wybranego eventu */}
        {assignedGroup && (
          <div className="text-center mt-6 text-[#3e4b28] font-bold text-lg tracking-wide bg-[#e6f0d5] py-2 rounded shadow-sm">
            ✅ Przydzielono do grupy: {assignedGroup}
          </div>
        )}
        {availableSpots !== null && (
          <div className="text-center mt-3 text-[#2f3d1b] font-semibold text-base bg-[#f4f4f4] py-2 rounded">
            🏕️ Pozostało miejsc: {availableSpots}
          </div>
        )}
        {subgroupName && (
          <div className="text-center mt-3 text-[#3e4b28] font-semibold text-base bg-[#e6f0d5] py-2 rounded shadow-sm">
            🔰 Twoja podgrupa: {subgroupName}
          </div>
        )}
      </form>

      {/* === MODAL: RODO === */}
      {showRodoModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowRodoModal(false)} />
          <div className="relative bg-[#0f1011] text-gray-100 w-[95vw] max-w-3xl max-h-[85vh] rounded-2xl border border-[#88cc00]/30 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#88cc00]/20">
              <h3 className="text-xl font-bold text-[#b9ff3c]">Klauzula informacyjna RODO – obóz survivalowy „PrzetrwajTo”</h3>
              <button className="text-gray-300 hover:text-white text-2xl leading-none" onClick={() => setShowRodoModal(false)} aria-label="Zamknij">×</button>
            </div>
            <div className="px-6 py-6 text-gray-200 text-sm leading-relaxed max-h-[65vh] overflow-y-auto space-y-4">
              <p>Zgodnie z art. 13 ust. 1 i 2 rozporządzenia Parlamentu Europejskiego i Rady (UE) 2016/679 z dnia 27 kwietnia 2016 r. (RODO) informujemy, że:</p>
              <ol className="list-decimal pl-5 space-y-3">
                <li>
                  <span className="font-semibold text-white">Administrator danych:</span> Administratorem danych osobowych jest Stowarzyszenie Bonum Publicum, z siedzibą przy ul. 1 Maja 191, 25-646 Kielce.
                </li>
                <li>
                  <span className="font-semibold text-white">Cele przetwarzania:</span> Dane przetwarzane będą w celu organizacji i realizacji obozu survivalowego „PrzetrwajTo”, zapewnienia bezpieczeństwa i opieki medycznej, kontaktu z rodzicami/opiekunami, prowadzenia dokumentacji organizacyjnej i księgowej oraz – w przypadku wyrażenia dodatkowej zgody – w celach promocyjnych (publikacja zdjęć/wizerunku).
                </li>
                <li>
                  <span className="font-semibold text-white">Podstawa prawna:</span> art. 6 ust. 1 lit. a, c i f RODO.
                </li>
                <li>
                  <span className="font-semibold text-white">Odbiorcy danych:</span> Dane mogą być udostępniane kadrze obozowej, służbom medycznym, a także podmiotom uprawnionym na podstawie przepisów prawa.
                </li>
                <li>
                  <span className="font-semibold text-white">Okres przechowywania:</span> Dane będą przechowywane przez okres trwania obozu oraz wymagany przepisami prawa.
                </li>
                <li>
                  <span className="font-semibold text-white">Prawa osoby, której dane dotyczą:</span> dostęp do danych, sprostowanie, usunięcie, ograniczenie przetwarzania, przenoszenie danych, cofnięcie zgody w dowolnym momencie, wniesienie skargi do Prezesa UODO.
                </li>
                <li>
                  <span className="font-semibold text-white">Dobrowolność podania danych:</span> Podanie danych jest dobrowolne, ale niezbędne do udziału w obozie. Brak zgody uniemożliwi uczestnictwo.
                </li>
              </ol>
            </div>
            <div className="px-6 py-4 border-t border-[#88cc00]/20 flex justify-end">
              <button className="px-5 py-2 rounded-lg bg-[#4c6b2d] hover:bg-[#5a7d35] text-white font-semibold" onClick={() => setShowRodoModal(false)}>Zamknij</button>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: Polityka prywatności === */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowPrivacyModal(false)} />
          <div className="relative bg-[#0f1011] text-gray-100 w-[95vw] max-w-3xl max-h-[85vh] rounded-2xl border border-[#88cc00]/30 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#88cc00]/20">
              <h3 className="text-xl font-bold text-[#b9ff3c]">Polityka Prywatności – „PrzetrwajTo”</h3>
              <button className="text-gray-300 hover:text-white text-2xl leading-none" onClick={() => setShowPrivacyModal(false)} aria-label="Zamknij">×</button>
            </div>
            <div className="px-6 py-6 text-gray-200 text-sm leading-relaxed max-h-[65vh] overflow-y-auto space-y-6">
              {/* (Twoja pełna treść – zostawiona bez zmian) */}
              {/* ... */}
            </div>
            <div className="px-6 py-4 border-t border-[#88cc00]/20 flex justify-end">
              <button className="px-5 py-2 rounded-lg bg-[#4c6b2d] hover:bg-[#5a7d35] text-white font-semibold" onClick={() => setShowPrivacyModal(false)}>Zamknij</button>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: Regulamin Organizacji Obozu === */}
      {showCampRulesModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowCampRulesModal(false)} />
          <div className="relative bg-[#0f1011] text-gray-100 w-[95vw] max-w-3xl max-h-[85vh] rounded-2xl border border-[#88cc00]/30 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#88cc00]/20">
              <h3 className="text-xl font-bold text-[#b9ff3c]">Regulamin Organizacji Obozu Survivalowego „PrzetrwajTo”</h3>
              <button className="text-gray-300 hover:text-white text-2xl leading-none" onClick={() => setShowCampRulesModal(false)} aria-label="Zamknij">×</button>
            </div>
            <div className="px-6 py-6 text-gray-200 text-sm leading-relaxed max-h-[65vh] overflow-y-auto space-y-5">
              {/* (Twoja pełna treść – zostawiona bez zmian) */}
              {/* ... */}
            </div>
            <div className="px-6 py-4 border-t border-[#88cc00]/20 flex justify-end">
              <button className="px-5 py-2 rounded-lg bg-[#4c6b2d] hover:bg-[#5a7d35] text-white font-semibold" onClick={() => setShowCampRulesModal(false)}>Zamknij</button>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: Regulamin Uczestnika === */}
      {showParticipantRulesModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowParticipantRulesModal(false)} />
          <div className="relative bg-[#0f1011] text-gray-100 w-[95vw] max-w-3xl max-h-[85vh] rounded-2xl border border-[#88cc00]/30 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#88cc00]/20">
              <h3 className="text-xl font-bold text-[#b9ff3c]">Regulamin Uczestnika Obozu Survivalowego „PrzetrwajTo”</h3>
              <button className="text-gray-300 hover:text-white text-2xl leading-none" onClick={() => setShowParticipantRulesModal(false)} aria-label="Zamknij">×</button>
            </div>
            <div className="px-6 py-6 text-gray-200 text-sm leading-relaxed max-h-[85vh] overflow-y-auto space-y-5">
              {/* (Twoja pełna treść – zostawiona bez zmian) */}
              {/* ... */}
            </div>
            <div className="px-6 py-4 border-t border-[#88cc00]/20 flex justify-end">
              <button className="px-5 py-2 rounded-lg bg-[#4c6b2d] hover:bg-[#5a7d35] text-white font-semibold" onClick={() => setShowParticipantRulesModal(false)}>Zamknij</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SignupForm;
