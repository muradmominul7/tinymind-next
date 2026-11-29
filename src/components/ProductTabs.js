"use client";

import { useState } from "react";

// Tabs of the product page (Description, Additional Information, Reviews).
// The content of every tab is made on the server and handed in; the inactive ones stay in the page
// (hidden), so the description is still read by search engines.
export default function ProductTabs({ tabs }) {
  const [active, setActive] = useState(tabs[0]?.id);

  return (
    <section className="mt-12">
      <div
        role="tablist"
        className="flex gap-2 overflow-x-auto whitespace-nowrap rounded-lg bg-secondary md:justify-center"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActive(tab.id)}
            className={`border-b-2 px-4 py-3 text-base font-semibold md:px-8 md:text-lg ${
              active === tab.id
                ? "border-brand text-heading"
                : "border-transparent text-body hover:text-heading"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          hidden={active !== tab.id}
          className="pt-8"
        >
          {tab.content}
        </div>
      ))}
    </section>
  );
}
