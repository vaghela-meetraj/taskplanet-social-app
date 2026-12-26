import './FilterTabs.css';

export default function FilterTabs({ activeTab, onChangeTab, isLoggedIn }) {
  const tabs = [
    { id: 'latest', label: 'For You' },
    { id: 'most_liked', label: 'Most Liked' },
    { id: 'most_commented', label: 'Most Commented' },
  ];

  if (isLoggedIn) {
    tabs.push({ id: 'my_posts', label: 'My Posts' });
  }

  return (
    <nav className="filter-tabs-bar" aria-label="Feed filters">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`filter-pill ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => onChangeTab(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
