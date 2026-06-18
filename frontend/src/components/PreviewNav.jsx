import { useLocation, useNavigate } from 'react-router-dom';

import { PREVIEW_PAGES } from '../routes';



export default function PreviewNav() {

  const location = useLocation();

  const navigate = useNavigate();



  return (

    <nav className="preview-nav" aria-label="Page preview navigation">

      <span className="me-2 opacity-75">Preview:</span>

      {PREVIEW_PAGES.map((p) => (

        <button

          key={p.path}

          type="button"

          className={location.pathname === p.path ? 'active' : ''}

          onClick={() => navigate(p.path)}

        >

          {p.label}

        </button>

      ))}

    </nav>

  );

}

