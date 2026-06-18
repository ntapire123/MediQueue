import { Link } from 'react-router-dom';

import { ROUTES } from '../routes';



export default function BrandLogo({

  size = 'md',

  light = false,

  showText = true,

  className = '',

}) {

  const iconClass = size === 'sm' ? 'mq-brand-icon' : 'auth-logo';



  return (

    <Link

      to={ROUTES.landing}

      className={`d-flex align-items-center gap-2 text-decoration-none ${

        light ? 'text-white' : 'text-body'

      } ${className}`.trim()}

      aria-label="MediQueue home"

    >

      <div className={iconClass}>

        <i className="bi bi-heart-pulse-fill" aria-hidden="true" />

      </div>

      {showText && size !== 'icon-only' && (

        <span className={`fw-bold ${size === 'lg' ? 'fs-4' : ''}`}>MediQueue</span>

      )}

    </Link>

  );

}

