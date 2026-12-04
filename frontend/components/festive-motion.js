'use client';

import { useEffect, useRef } from 'react';
import { Snowflake } from 'lucide-react';

const preferenceKey = 'lumino:festive-motion';

function syncMotionButton(button, disabled) {
  button.setAttribute('aria-pressed', String(!disabled));
}

export function FestivePlayback() {
  useEffect(() => {
    const root = document.documentElement;
    const syncPlayback = () => {
      root.toggleAttribute('data-festive-playing', !document.hidden);
    };
    try {
      root.toggleAttribute('data-festive-off', sessionStorage.getItem(preferenceKey) === 'off');
    } catch {
      // The control still works when storage is unavailable.
    }
    root.setAttribute('data-festive-ready', '');
    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback);
      root.removeAttribute('data-festive-playing');
      root.removeAttribute('data-festive-ready');
      root.removeAttribute('data-festive-off');
    };
  }, []);

  return null;
}

export function FestiveMotion() {
  const control = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    let disabled = root.hasAttribute('data-festive-off');
    try {
      disabled = sessionStorage.getItem(preferenceKey) === 'off';
    } catch {
      // The current document still holds the preference.
    }
    syncMotionButton(control.current, disabled);
  }, []);

  function toggleMotion(event) {
    const button = event.currentTarget;
    const disabled = button.getAttribute('aria-pressed') === 'true';
    document.documentElement.toggleAttribute('data-festive-off', disabled);
    syncMotionButton(button, disabled);
    try {
      sessionStorage.setItem(preferenceKey, disabled ? 'off' : 'on');
    } catch {
      // The current page still reflects the preference.
    }
  }

  return <button ref={control} type="button" className="festive-motion"
    aria-label="Festive animations" aria-pressed="true" onClick={toggleMotion}>
    <Snowflake aria-hidden="true" size={16} />
  </button>;
}

export function FestiveScene({ children, className = '' }) {
  const scene = useRef(null);
  useEffect(() => {
    const element = scene.current;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute('data-festive-visible', entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={scene} className={`christmas-scene ${className}`} aria-hidden="true">{children}</div>;
}
