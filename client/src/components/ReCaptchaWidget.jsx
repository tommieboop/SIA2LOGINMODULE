import { forwardRef } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';

const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI';

const ReCaptchaWidget = forwardRef(function ReCaptchaWidget({ onChange, onExpired }, ref) {
  return (
    <div className="captcha-wrapper" style={{ margin: '12px 0 8px' }}>
      <ReCAPTCHA
        ref={ref}
        sitekey={siteKey}
        onChange={onChange}
        onExpired={onExpired}
        theme="light"
      />
    </div>
  );
});

export default ReCaptchaWidget;
