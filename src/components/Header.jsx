const NAV = [
  ['', 'Plan'],
  ['crops', 'Crops'],
  ['calendar', 'Calendar'],
  ['layout', 'Layout'],
  ['shopping', 'Shopping'],
  ['harvest', 'Harvest'],
  ['journal', 'Journal'],
  ['data', 'Data']
];

export default function Header({ route }) {
  const current = route === 'crop' ? 'crops' : route === 'setup' ? '' : route;
  return (
    <header className="app-header">
      <a className="brand" href="#/" aria-label="Plotwise home">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Plotwise" width="150" height="32" />
      </a>
      <nav aria-label="Main">
        <ul>
          {NAV.map(([path, label]) => (
            <li key={label}>
              <a href={`#/${path}`} aria-current={current === path ? 'page' : undefined}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
