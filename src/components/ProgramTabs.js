import React, { useState } from 'react';

const rodzinna = [
  {
    title: "Dzień 1: Wspólny start",
    subtitle: "Rodzinne rozpoczęcie przygody",
    items: [
      "Przyjazd i rozpakowanie",
      "Wprowadzenie do survivalu",
      "Pakowanie plecaka pod presją",
      "Budowa obozowiska i wspólne ognisko"
    ]
  },
  {
    title: "Dzień 2: Wspólne wyzwania",
    subtitle: "Rodzinne wyzwania i nauka",
    items: [
      "Terenowa wyprawa z mapą i kompasem",
      "Nauka rozpalania ognia i uzdatniania wody",
      "Rodzinny obiad w terenie",
      "Nocna misja z niespodzianką"
    ]
  },
  {
    title: "Dzień 3: Zgrani w terenie",
    subtitle: "Podsumowanie obozu",
    items: [
      "Podsumowanie i wręczenie pamiątek",
      "Pożegnanie z lasem"
    ]
  }
];

const dorosli = [
  {
    title: "Dzień 1: Start w nieznane",
    subtitle: "Survival od pierwszej godziny",
    items: [
      "Przyjazd, sprawdzenie sprzętu",
      "Wprowadzenie do survivalu",
      "Pakowanie pod presją",
      "Pierwszy nocleg w dziczy"
    ]
  },
  {
    title: "Dzień 2: Umiejętność to siła",
    subtitle: "Najważniejsze techniki survivalowe",
    items: [
      "Orientacja w terenie",
      "Ogień, woda, jedzenie",
      "Zadania indywidualne i zespołowe",
      "Nocny marsz z noktowizją"
    ]
  },
  {
    title: "Dzień 3: Powrót z tarczą",
    subtitle: "Zakończenie szkolenia",
    items: [
      "Podsumowanie umiejętności",
      "Opcjonalny wyjazd na strzelnicę"
    ]
  }
];

const ProgramTabs = () => {
  const [activeTab, setActiveTab] = useState('rodzinny');
  const data = activeTab === 'rodzinny' ? rodzinna : dorosli;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-center mb-10 gap-4">
        <button
          onClick={() => setActiveTab('rodzinny')}
          className={`py-2 px-6 rounded-full text-white text-lg font-semibold transition shadow-lg ${
            activeTab === 'rodzinny' ? 'bg-[#88cc00]' : 'bg-[#333]'
          }`}
        >
          Wersja rodzinna
        </button>
        <button
          onClick={() => setActiveTab('dorosli')}
          className={`py-2 px-6 rounded-full text-white text-lg font-semibold transition shadow-lg ${
            activeTab === 'dorosli' ? 'bg-[#88cc00]' : 'bg-[#333]'
          }`}
        >
          Wersja dla dorosłych
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-left">
        {data.map((day, index) => (
          <div
            key={index}
            className="bg-[#1c1c1c] p-10 rounded-3xl border border-[#88cc00] shadow-xl hover:scale-[1.02] hover:shadow-[#88cc00]/70 transition-all duration-500"
          >
            <h3 className="text-2xl text-white font-bold mb-3">
              {day.title}
            </h3>
            <div className="bg-[#2a2a2a] text-lime-200 text-[16px] italic px-4 py-3 mb-6 rounded-lg shadow-inner leading-snug">
              {day.subtitle}
            </div>
            <ul className="list-disc list-inside text-gray-200 text-[17px] leading-relaxed space-y-2">
              {day.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Przycisk PDF */}
      <div className="text-center mt-14">
        <a
          href={activeTab === 'rodzinny' ? "/pdf/program-rodzinny.pdf" : "/pdf/program-dorosly.pdf"}
          target="_blank"
          className="inline-block bg-[#4c6b2d] hover:bg-[#5a7d35] text-white text-lg font-semibold py-3 px-6 rounded-full shadow-lg transition"
        >
          📄 Pobierz szczegółowy program PDF ({activeTab === 'rodzinny' ? "rodzinny" : "dla dorosłych"})
        </a>
      </div>
    </div>
  );
};

export default ProgramTabs;
