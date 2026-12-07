import { useEffect, useMemo, useState } from "react";
import "./App.css";

const STORAGE_KEY = "splitsmart-groups";

const MENU_ITEMS = [
  {
    id: "paneer-tikka",
    name: "Paneer Tikka Bowl",
    description: "Smoky paneer, mint chutney & fresh greens",
    price: 249,
    category: "Mains",
    tag: "Bestseller",
    image:
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=85",
  },
  {
    id: "butter-chicken",
    name: "Butter Chicken",
    description: "Creamy tomato gravy with tender chicken",
    price: 329,
    category: "Mains",
    tag: "Popular",
    isVeg: false,
    image:
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=85",
  },
  {
    id: "masala-dosa",
    name: "Masala Dosa",
    description: "Crispy dosa, potato masala & coconut chutney",
    price: 189,
    category: "Mains",
    tag: "Veg",
    image:
      "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=85",
  },
  {
    id: "margherita",
    name: "Classic Margherita",
    description: "Fresh basil, mozzarella & slow-roasted tomato",
    price: 279,
    category: "Mains",
    tag: "Veg",
    image:
      "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=800&q=85",
  },
  {
    id: "garlic-bread",
    name: "Cheesy Garlic Bread",
    description: "Toasted sourdough with herbed garlic butter",
    price: 149,
    category: "Sides",
    tag: "Veg",
    image:
      "https://images.unsplash.com/photo-1573140401552-3fab0b24306f?auto=format&fit=crop&w=800&q=85",
  },
  {
    id: "brownie",
    name: "Chocolate Brownie",
    description: "Warm fudge brownie with a chocolate centre",
    price: 129,
    category: "Desserts",
    tag: "Sweet treat",
    image:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=85",
  },
  {
    id: "lemonade",
    name: "Fresh Lime Soda",
    description: "Freshly squeezed lime, mint & a little sparkle",
    price: 89,
    category: "Drinks",
    tag: "Refreshing",
    image:
      "https://images.unsplash.com/photo-1513558161293-cdaf765edfd7?auto=format&fit=crop&w=800&q=85",
  },
  {
    id: "iced-coffee",
    name: "Cold Coffee",
    description: "Slow-brewed coffee, chilled & lightly sweetened",
    price: 139,
    category: "Drinks",
    tag: "Fan favourite",
    image:
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=85",
  },
];

const CATEGORIES = ["All", "Mains", "Sides", "Desserts", "Drinks"];
const DELIVERY_FEE = 49;
const PLATFORM_FEE = 12;

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getStoredGroups() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load saved SplitSmart groups.", error);
    return [];
  }
}

function getGroupSubtotal(group, memberId) {
  const cart = group.carts?.[memberId] ?? [];
  return cart.reduce((total, entry) => {
    const item = MENU_ITEMS.find((menuItem) => menuItem.id === entry.itemId);
    return total + (item ? item.price * entry.quantity : 0);
  }, 0);
}

function allocateProportionally(total, members, subtotal) {
  if (!subtotal || !total) return members.map(() => 0);
  const exactShares = members.map((member) => (total * member.subtotal) / subtotal);
  const shares = exactShares.map(Math.floor);
  let remainder = total - shares.reduce((sum, share) => sum + share, 0);
  const remainderOrder = exactShares
    .map((share, index) => ({ index, fraction: share - shares[index] }))
    .sort((first, second) => second.fraction - first.fraction);

  for (let index = 0; index < remainder; index += 1) {
    shares[remainderOrder[index].index] += 1;
  }
  return shares;
}

function calculateBills(group) {
  const members = group.members.map((member) => ({
    ...member,
    subtotal: getGroupSubtotal(group, member.id),
  }));
  const subtotal = members.reduce((sum, member) => sum + member.subtotal, 0);
  const deliveryFee = subtotal > 0 ? DELIVERY_FEE : 0;
  const platformFee = subtotal > 0 ? PLATFORM_FEE : 0;
  const discount = subtotal > 0 ? Math.min(60, Math.round(subtotal * 0.1)) : 0;
  const deliveryShares = allocateProportionally(deliveryFee, members, subtotal);
  const platformShares = allocateProportionally(platformFee, members, subtotal);
  const discountShares = allocateProportionally(discount, members, subtotal);

  const bills = members.map((member, index) => {
    const delivery = deliveryShares[index];
    const platform = platformShares[index];
    const discountShare = discountShares[index];
    return {
      ...member,
      delivery,
      platform,
      discount: discountShare,
      total: Math.max(0, member.subtotal + delivery + platform - discountShare),
    };
  });

  return {
    bills,
    subtotal,
    deliveryFee,
    platformFee,
    discount,
    total: subtotal + deliveryFee + platformFee - discount,
  };
}

function Button({ children, className = "", ...props }) {
  return (
    <button className={`button ${className}`} {...props}>
      {children}
    </button>
  );
}

function FoodPhoto({ src, alt, className, fallback }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <div className={`${className} photo-fallback`} role="img" aria-label={alt}>{fallback}</div>;
  }
  return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

function Brand({ onClick }) {
  return (
    <button className="brand" type="button" onClick={onClick} aria-label="Go home">
      <span className="brand-mark">s</span>
      <span>
        <strong>split<span>smart</span></strong>
        <small>GOOD FOOD. FAIR BILLS.</small>
      </span>
    </button>
  );
}

function GroupModal({ onClose, onCreate }) {
  const [name, setName] = useState("");
  const [people, setPeople] = useState("You, Alex, Sam");

  function submit(event) {
    event.preventDefault();
    const members = people
      .split(/[,\n]/)
      .map((person) => person.trim())
      .filter(Boolean);
    onCreate(name.trim(), [...new Set(members)]);
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal-card" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="modal-icon">✳</div>
        <p className="eyebrow">LET'S MAKE IT A GROUP THING</p>
        <h2>Create your food crew</h2>
        <p className="modal-copy">One order, everyone picks their own plate.</p>
        <label className="field-label" htmlFor="group-name">Group name</label>
        <input
          id="group-name"
          className="text-input"
          placeholder="e.g. Friday lunch crew"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          autoFocus
        />
        <label className="field-label" htmlFor="group-people">Who's ordering?</label>
        <textarea
          id="group-people"
          className="text-input textarea"
          placeholder="Add names, separated by commas"
          value={people}
          onChange={(event) => setPeople(event.target.value)}
          required
        />
        <p className="input-hint">Separate names with commas or put each on a new line.</p>
        <Button className="button-primary modal-submit" type="submit">
          Create group <span>→</span>
        </Button>
      </form>
    </div>
  );
}

function AddMemberModal({ onClose, onAdd }) {
  const [name, setName] = useState("");
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal-card compact-modal"
        onSubmit={(event) => {
          event.preventDefault();
          onAdd(name.trim());
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close">×</button>
        <div className="modal-icon">＋</div>
        <p className="eyebrow">THE MORE THE MERRIER</p>
        <h2>Add to the table</h2>
        <label className="field-label" htmlFor="member-name">Member name</label>
        <input
          id="member-name"
          className="text-input"
          placeholder="Enter their name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          autoFocus
        />
        <Button className="button-primary modal-submit" type="submit">Add member <span>→</span></Button>
      </form>
    </div>
  );
}

function MemberPicker({ members, selectedId, onSelect, onAdd }) {
  return (
    <section className="member-picker">
      <div className="section-heading">
        <div>
          <p className="eyebrow">WHO'S ORDERING?</p>
          <h2>Pick your plate</h2>
        </div>
        <button className="text-button add-person" type="button" onClick={onAdd}>
          <span>＋</span> Add someone
        </button>
      </div>
      <div className="member-list">
        {members.map((member, index) => (
          <button
            className={`member-chip ${selectedId === member.id ? "is-selected" : ""}`}
            key={member.id}
            type="button"
            onClick={() => onSelect(member.id)}
          >
            <span className={`avatar avatar-${index % 5}`}>{member.name.slice(0, 1).toUpperCase()}</span>
            <span>{member.name}{index === 0 ? <small> · organizer</small> : null}</span>
            {selectedId === member.id ? <span className="selected-check">✓</span> : null}
          </button>
        ))}
      </div>
    </section>
  );
}

function MenuCard({ item, quantity, onAdd, onRemove }) {
  return (
    <article className="menu-card">
      <div className="menu-image-wrap">
        <FoodPhoto
          src={item.image}
          alt={item.name}
          className="menu-image"
          fallback={item.category === "Drinks" ? "🥤" : item.category === "Desserts" ? "🍫" : item.category === "Sides" ? "🥖" : "🍛"}
        />
        <span className="food-tag">{item.tag}</span>
      </div>
      <div className="menu-card-content">
        <div className="food-title-line">
          <span
            className={item.isVeg === false ? "veg-indicator non-veg-indicator" : "veg-indicator"}
            aria-label={item.isVeg === false ? "Non-vegetarian" : "Vegetarian"}
          />
          <h3>{item.name}</h3>
        </div>
        <p className="food-description">{item.description}</p>
        <div className="menu-card-bottom">
          <strong>{formatCurrency(item.price)}</strong>
          {quantity > 0 ? (
            <div className="quantity-control">
              <button type="button" onClick={onRemove} aria-label={`Remove one ${item.name}`}>−</button>
              <span>{quantity}</span>
              <button type="button" onClick={onAdd} aria-label={`Add one ${item.name}`}>+</button>
            </div>
          ) : (
            <button type="button" className="add-button" onClick={onAdd}>ADD <span>＋</span></button>
          )}
        </div>
      </div>
    </article>
  );
}

function YourCart({ group, member, bill, onAdd, onRemove, onViewBills }) {
  const cart = group.carts?.[member?.id] ?? [];
  const cartItems = cart
    .map((entry) => ({
      ...entry,
      item: MENU_ITEMS.find((menuItem) => menuItem.id === entry.itemId),
    }))
    .filter((entry) => entry.item);

  return (
    <aside className="cart-panel">
      <div className="cart-title">
        <div>
          <p className="eyebrow">YOUR ORDER</p>
          <h2>{member?.name || "Your"}'s bag <span className="cart-count">{cartItems.reduce((sum, row) => sum + row.quantity, 0)}</span></h2>
        </div>
        <span className="cart-emoji">🛍️</span>
      </div>
      {!cartItems.length ? (
        <div className="empty-cart">
          <span>🍽️</span>
          <strong>Your plate is waiting</strong>
          <p>Add something delicious from the menu.</p>
        </div>
      ) : (
        <div className="cart-items">
          {cartItems.map(({ item, quantity }) => (
            <div className="cart-row" key={item.id}>
              <div className="cart-item-name">
                <strong>{item.name}</strong>
                <small>{formatCurrency(item.price)} each</small>
              </div>
              <div className="cart-row-end">
                <div className="quantity-control mini-quantity">
                  <button type="button" onClick={() => onRemove(item.id)} aria-label={`Remove one ${item.name}`}>−</button>
                  <span>{quantity}</span>
                  <button type="button" onClick={() => onAdd(item.id)} aria-label={`Add one ${item.name}`}>+</button>
                </div>
                <strong>{formatCurrency(item.price * quantity)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="cart-divider" />
      <div className="cart-total-row"><span>Your food</span><strong>{formatCurrency(bill?.subtotal ?? 0)}</strong></div>
      <div className="cart-note">Delivery, fees & discount are split fairly at checkout.</div>
      <Button className="button-primary cart-continue" onClick={onViewBills}>
        See everyone's split <span>→</span>
      </Button>
      <p className="secure-note"><span>✦</span> No surprises. Just your fair share.</p>
    </aside>
  );
}

function BillCard({ bill, paid, onPay }) {
  return (
    <article className={`bill-card ${paid ? "bill-paid" : ""}`}>
      <div className="bill-member-head">
        <span className="avatar avatar-0">{bill.name.slice(0, 1).toUpperCase()}</span>
        <div className="bill-member-name"><strong>{bill.name}</strong><small>Individual breakdown</small></div>
        <span className={`status-pill ${paid ? "status-paid" : "status-pending"}`}>
          <span />{paid ? "Paid" : "Pending"}
        </span>
      </div>
      <div className="bill-lines">
        <div><span>Food total</span><strong>{formatCurrency(bill.subtotal)}</strong></div>
        <div><span>Delivery share</span><strong>{formatCurrency(bill.delivery)}</strong></div>
        <div><span>Platform fee share</span><strong>{formatCurrency(bill.platform)}</strong></div>
        <div className="discount-line"><span>Group discount</span><strong>− {formatCurrency(bill.discount)}</strong></div>
      </div>
      <div className="bill-total">
        <span>YOUR TOTAL</span>
        <strong>{formatCurrency(bill.total)}</strong>
      </div>
      {paid ? (
        <div className="paid-confirmation"><span>✓</span> Payment confirmed — nice one!</div>
      ) : (
        <Button className="button-pay" onClick={() => onPay(bill.id)} disabled={bill.total === 0}>
          {bill.total === 0 ? "Add food to get started" : `Mark ${bill.name} as paid`} <span>→</span>
        </Button>
      )}
    </article>
  );
}

function App() {
  const [groups, setGroups] = useState(getStoredGroups);
  const [activeGroupId, setActiveGroupId] = useState(() => {
    try {
      return window.localStorage.getItem(`${STORAGE_KEY}-active`) || "";
    } catch (error) {
      console.error("Could not load the last active SplitSmart group.", error);
      return "";
    }
  });
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [view, setView] = useState("order");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [toast, setToast] = useState("");
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    function showStorageError() {
      setStorageError(true);
    }
    window.addEventListener("splitsmart-storage-error", showStorageError);
    return () => window.removeEventListener("splitsmart-storage-error", showStorageError);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
      window.localStorage.setItem(`${STORAGE_KEY}-active`, activeGroupId);
    } catch (error) {
      console.error("Could not save SplitSmart changes.", error);
      window.dispatchEvent(new Event("splitsmart-storage-error"));
    }
  }, [groups, activeGroupId]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeGroup = groups.find((group) => group.id === activeGroupId);
  const selectedMember =
    activeGroup?.members.find((member) => member.id === selectedMemberId) ??
    activeGroup?.members[0];
  const billSummary = useMemo(
    () => (activeGroup ? calculateBills(activeGroup) : null),
    [activeGroup],
  );
  const selectedBill = billSummary?.bills.find((bill) => bill.id === selectedMember?.id);
  const visibleItems = MENU_ITEMS.filter((item) => {
    const matchesCategory = category === "All" || item.category === category;
    const matchesSearch = `${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  function createGroup(name, names) {
    if (!name || !names.length) return;
    const members = names.map((memberName) => ({ id: makeId(), name: memberName }));
    const group = {
      id: makeId(),
      name,
      createdAt: new Date().toISOString(),
      members,
      carts: Object.fromEntries(members.map((member) => [member.id, []])),
      paidIds: [],
    };
    setGroups((previous) => [group, ...previous]);
    setActiveGroupId(group.id);
    setSelectedMemberId(members[0].id);
    setView("order");
    setModal("");
    setToast(`${name} is ready to order!`);
  }

  function updateActiveGroup(updater) {
    setGroups((previous) =>
      previous.map((group) => (group.id === activeGroupId ? updater(group) : group)),
    );
  }

  function addMember(name) {
    if (!name || activeGroup?.members.some((member) => member.name.toLowerCase() === name.toLowerCase())) {
      setToast(name ? "That person is already in this group." : "Enter a member name first.");
      return;
    }
    const member = { id: makeId(), name };
    updateActiveGroup((group) => ({
      ...group,
      members: [...group.members, member],
      carts: { ...group.carts, [member.id]: [] },
    }));
    setSelectedMemberId(member.id);
    setModal("");
    setToast(`${name} joined the group.`);
  }

  function updateCart(itemId, change) {
    if (!selectedMember || !activeGroup) return;
    updateActiveGroup((group) => {
      const current = group.carts?.[selectedMember.id] ?? [];
      const existing = current.find((entry) => entry.itemId === itemId);
      const next = existing
        ? current
            .map((entry) =>
              entry.itemId === itemId
                ? { ...entry, quantity: entry.quantity + change }
                : entry,
            )
            .filter((entry) => entry.quantity > 0)
        : change > 0
          ? [...current, { itemId, quantity: 1 }]
          : current;
      return {
        ...group,
        carts: { ...group.carts, [selectedMember.id]: next },
        paidIds: (group.paidIds ?? []).filter((id) => id !== selectedMember.id),
      };
    });
  }

  function confirmPayment(memberId) {
    const member = activeGroup?.members.find((person) => person.id === memberId);
    if (!member || getGroupSubtotal(activeGroup, memberId) === 0) return;
    updateActiveGroup((group) => ({
      ...group,
      paidIds: [...new Set([...(group.paidIds ?? []), memberId])],
    }));
    setToast(`${member.name}'s payment is confirmed.`);
  }

  function openGroup(group) {
    setActiveGroupId(group.id);
    setSelectedMemberId(group.members[0]?.id ?? "");
    setView("order");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Brand onClick={() => { setActiveGroupId(""); setView("order"); }} />
          <nav className="top-nav" aria-label="Main navigation">
            {activeGroup ? (
              <>
                <button className={`nav-link ${view === "order" ? "nav-active" : ""}`} onClick={() => setView("order")} type="button">Order food</button>
                <button className={`nav-link ${view === "bills" ? "nav-active" : ""}`} onClick={() => setView("bills")} type="button">Bill split</button>
              </>
            ) : (
              <a className="nav-link" href="#how-it-works">How it works</a>
            )}
          </nav>
          <div className="topbar-actions">
            {groups.length > 0 && (
              <select
                className="group-select"
                aria-label="Switch group"
                value={activeGroupId}
                onChange={(event) => {
                  const group = groups.find((entry) => entry.id === event.target.value);
                  if (group) openGroup(group);
                  else { setActiveGroupId(""); setView("order"); }
                }}
              >
                <option value="">My groups</option>
                {groups.map((group) => <option value={group.id} key={group.id}>{group.name}</option>)}
              </select>
            )}
            <Button className="button-primary nav-create" onClick={() => setModal("create")}>
              <span className="nav-plus">＋</span> Create group
            </Button>
            <span className="profile-avatar">S</span>
          </div>
        </div>
      </header>

      {storageError && (
        <div className="storage-warning" role="status">
          Your changes couldn’t be saved on this device. Check your browser’s local storage settings.
        </div>
      )}

      {activeGroup ? (
        <main className="workspace page-width">
          <div className="breadcrumb">
            <button type="button" onClick={() => { setActiveGroupId(""); setView("order"); }}>Home</button>
            <span>/</span><span>{activeGroup.name}</span>
          </div>
          <section className="group-banner">
            <div className="group-banner-copy">
              <div className="group-title-line"><span className="group-symbol">✳</span><p className="eyebrow">YOUR GROUP ORDER</p></div>
              <h1>{activeGroup.name}</h1>
              <p>One delicious order, split the fair way.</p>
            </div>
            <div className="banner-stats">
              <div><strong>{activeGroup.members.length}</strong><span>hungry people</span></div>
              <i />
              <div><strong>{formatCurrency(billSummary?.total ?? 0)}</strong><span>group total</span></div>
              <button type="button" onClick={() => setView("bills")}>View split <span>↗</span></button>
            </div>
          </section>

          <div className="workspace-content">
            <div className="order-column">
              <MemberPicker
                members={activeGroup.members}
                selectedId={selectedMember?.id}
                onSelect={setSelectedMemberId}
                onAdd={() => setModal("add")}
              />
              {view === "order" ? (
                <section className="menu-section">
                  <div className="menu-heading">
                    <div><p className="eyebrow">MADE FOR YOUR CREW</p><h2>What sounds good?</h2></div>
                    <label className="search-box">
                      <span>⌕</span>
                      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a dish" aria-label="Search menu" />
                      {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search">×</button>}
                    </label>
                  </div>
                  <div className="category-list">
                    {CATEGORIES.map((entry) => (
                      <button
                        key={entry}
                        type="button"
                        className={`category-pill ${category === entry ? "category-active" : ""}`}
                        onClick={() => setCategory(entry)}
                      >{entry}</button>
                    ))}
                  </div>
                  {visibleItems.length ? (
                    <div className="menu-grid">
                      {visibleItems.map((item) => {
                        const quantity = (activeGroup.carts?.[selectedMember?.id] ?? [])
                          .find((entry) => entry.itemId === item.id)?.quantity ?? 0;
                        return (
                          <MenuCard
                            key={item.id}
                            item={item}
                            quantity={quantity}
                            onAdd={() => updateCart(item.id, 1)}
                            onRemove={() => updateCart(item.id, -1)}
                          />
                        );
                      })}
                    </div>
                  ) : <div className="no-results">No dishes found. Try another search.</div>}
                </section>
              ) : (
                <section className="bills-section">
                  <div className="menu-heading">
                    <div><p className="eyebrow">EVERY RUPEE, ACCOUNTED FOR</p><h2>The fair-share breakdown</h2></div>
                    <span className="transparent-label">DEMO CHECKOUT · NO REAL PAYMENT</span>
                  </div>
                  <div className="fairness-note"><span>✦</span><p>Delivery, platform fees and the group discount are each split <strong>in proportion to what everyone ordered.</strong> No awkward mental math.</p></div>
                  <div className="bill-grid">
                    {billSummary?.bills.map((bill) => (
                      <BillCard
                        key={bill.id}
                        bill={bill}
                        paid={(activeGroup.paidIds ?? []).includes(bill.id)}
                        onPay={confirmPayment}
                      />
                    ))}
                  </div>
                  <div className="group-total-card">
                    <div><p className="eyebrow">GROUP TOTAL</p><strong>{formatCurrency(billSummary?.total ?? 0)}</strong></div>
                    <div className="group-total-stats">
                      <span><i className="status-dot dot-paid" />{(activeGroup.paidIds ?? []).length} paid</span>
                      <span><i className="status-dot dot-pending" />{activeGroup.members.length - (activeGroup.paidIds ?? []).length} pending</span>
                    </div>
                  </div>
                </section>
              )}
            </div>
            <YourCart
              group={activeGroup}
              member={selectedMember}
              bill={selectedBill}
              onAdd={(itemId) => updateCart(itemId, 1)}
              onRemove={(itemId) => updateCart(itemId, -1)}
              onViewBills={() => setView("bills")}
            />
          </div>
        </main>
      ) : (
        <Home
          groups={groups}
          onCreate={() => setModal("create")}
          onOpen={openGroup}
        />
      )}

      <footer className="footer">
        <Brand onClick={() => { setActiveGroupId(""); setView("order"); }} />
        <span>Good food tastes better when it’s fair. <span className="footer-heart">♥</span></span>
        <span>© 2026 SplitSmart</span>
      </footer>

      {modal === "create" && <GroupModal onClose={() => setModal("")} onCreate={createGroup} />}
      {modal === "add" && <AddMemberModal onClose={() => setModal("")} onAdd={addMember} />}
      {toast && <div className="toast" role="status"><span>✓</span>{toast}</div>}
    </div>
  );
}

function Home({ groups, onCreate, onOpen }) {
  return (
    <main>
      <section className="hero-section">
        <div className="hero-inner page-width">
          <div className="hero-copy">
            <span className="hero-kicker"><span>✳</span> YOUR GROUP ORDER, SORTED</span>
            <h1>Big cravings.<br /><span>Zero bill-splitting</span><br />drama.</h1>
            <p>Order together, choose your own food, and pay only your fair share. Good food. Better friendships.</p>
            <div className="hero-actions">
              <Button className="button-primary hero-cta" onClick={onCreate}>Create a group <span>→</span></Button>
              <div className="hero-social-proof">
                <div className="avatar-stack"><span>A</span><span>M</span><span>R</span></div>
                <span>Friendship-saving math<br /><strong>included, always.</strong></span>
              </div>
            </div>
            <div className="hero-perks">
              <span><i>✓</i> Item-wise ordering</span>
              <span><i>✓</i> Fair fee split</span>
              <span><i>✓</i> No real payment needed</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-food-image">
              <FoodPhoto
                src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1100&q=90"
                alt="A table filled with a shared meal"
                className="hero-photo"
                fallback="🍛"
              />
              <div className="hero-image-gradient" />
              <div className="floating-label label-top"><span className="label-icon">↗</span><span><strong>Everyone gets their own bill</strong><small>Fair & square. Every time.</small></span></div>
              <div className="floating-label label-bottom"><span className="label-check">✓</span><span><strong>Order's looking good!</strong><small>4 people · 8 delicious picks</small></span></div>
              <span className="hero-art-sticker">made for<br /><strong>the group chat</strong> ✳</span>
            </div>
            <span className="hero-sparkle sparkle-one">✳</span><span className="hero-sparkle sparkle-two">✦</span>
          </div>
        </div>
        <div className="hero-bottom-note page-width"><span>SCROLL A LITTLE, SAVE A LOT OF AWKWARDNESS</span><span>↓</span></div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="page-width">
          <div className="section-title-center"><p className="eyebrow">LESS MATH, MORE MUNCHING</p><h2>Group ordering, <span>finally figured out.</span></h2><p>All the fun of a shared meal. None of the “who had the extra fries?”</p></div>
          <div className="steps-grid">
            <div className="step-card"><span className="step-number">01</span><span className="step-icon step-orange">✳</span><h3>Start your group</h3><p>Name your crew and add everyone who’s hungry.</p></div>
            <div className="step-card"><span className="step-number">02</span><span className="step-icon step-peach">♨</span><h3>Pick your own plate</h3><p>Everyone adds their own favourites to one shared order.</p></div>
            <div className="step-card"><span className="step-number">03</span><span className="step-icon step-yellow">↗</span><h3>Pay your fair share</h3><p>Fees and discounts are split by what each person ordered.</p></div>
          </div>
        </div>
      </section>

      {groups.length > 0 && (
        <section className="recent-section page-width">
          <div className="recent-heading"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>Your groups</h2></div><button className="text-button" type="button" onClick={onCreate}>＋ New group</button></div>
          <div className="recent-grid">
            {groups.map((group) => (
              <button className="recent-group-card" type="button" key={group.id} onClick={() => onOpen(group)}>
                <span className="recent-group-icon">✳</span><span className="recent-group-info"><strong>{group.name}</strong><small>{group.members.length} hungry people · continue ordering</small></span><span className="recent-arrow">→</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="closing-cta page-width"><div><p className="eyebrow">YOUR GROUP CHAT IS WAITING</p><h2>Make the next meal<br />a little more <span>delicious.</span></h2></div><Button className="button-primary hero-cta" onClick={onCreate}>Let's split something <span>→</span></Button><span className="closing-doodle">✳</span></section>
    </main>
  );
}

export default App;
