import { KaryCompanion } from './KaryCompanion';
import type { ReactNode } from 'react';
import './PageHeader.css';

import dashboard from '../../assets/kary/dashboard.webp';
import library from '../../assets/kary/library.webp?inline';
import diary from '../../assets/kary/diary.webp';
import water from '../../assets/kary/water.webp';
import progress from '../../assets/kary/progress.webp';
import settings from '../../assets/kary/settings.webp';
import onboarding from '../../assets/kary/onboarding.webp';
import onboardingSuccess from '../../assets/kary/onboarding-success.webp';

const karyImages = {
  dashboard,
  library,
  diary,
  water,
  progress,
  settings,
  onboarding,
  'onboarding-success': onboardingSuccess,
};

type PageHeaderProps = {
  page: keyof typeof karyImages;
  eyebrow: string;
  title: ReactNode;
  message: string;
  children?: ReactNode;
};

export function PageHeader({ page, eyebrow, title, message, children }: PageHeaderProps) {
  return (
    <div className="kary-page-header">
      {page === 'onboarding' || page === 'onboarding-success' ? (
        <div className="kary-banner">
          <div className="kary-banner-content">
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="muted">{message}</p>
          </div>

          <img className="kary-banner-image" src={karyImages[page]} alt="" draggable={false} />
        </div>
      ) : (
        <div className="kary-heading">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <KaryCompanion artwork={karyImages[page]} message={message} />
        </div>
      )}{' '}
      {children && <div className="kary-header-actions">{children}</div>}
    </div>
  );
}
