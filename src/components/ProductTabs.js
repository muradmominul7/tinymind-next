"use client";

import { useEffect, useState } from "react";

// Tabs of the product page (Description, Additional Information, Reviews, Questions).
// The content of every tab is made on the server and handed in; the inactive ones stay in the page
// (hidden), so the description is still read by search engines.
// The open tab is kept in the address (#reviews, #questions), so reloading the page or sharing the link
// opens the same tab. The first tab keeps the plain address.
export default function ProductTabs({ tabs }) {
  const [active, setActive] = useState(tabs[0]?.id);

  useEffect(() => {
    function fromHash() {
      const id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
      if (id && tabs.some((tab) => tab.id === id)) setActive(id);
    }

    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  function open(id) {
    setActive(id);

    // replaceState: no new history entry and no jump of the page.
    const url = id === tabs[0]?.id
      ? `${window.location.pathname}${window.location.search}`
      : `#${id}`;
    window.history.replaceState(window.history.state, "", url);
  }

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
            onClick={() => open(tab.id)}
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
