import React from 'react';
import s from './AuthSplash.module.scss';

// Shown while Keycloak's check-sso resolves and while a protected route redirects —
// keeps the RégieArt identity on screen instead of a blank flash.
export function AuthSplash() {
  return (
    <div className={s.root}>
      <div className={s.mark}>
        <div className={s.brandMark}>RA</div>
        <div className={s.spinner} />
      </div>
    </div>
  );
}
