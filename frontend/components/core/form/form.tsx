
import { Button } from '../button/button';
import styles from './form.module.css';

type FormData = { email: string; password: string };
type Props = {
  title: string;
  buttonText: string;
  formData: FormData;
  setFormData: (data: FormData) => void;
  callback: () => void;
  error: { message: string } | null;
  isLogin: boolean;
};

const isValidEmail = (email: string) => {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
};

export default function Form({
  title,
  buttonText,
  formData,
  setFormData,
  callback,
  error,
  isLogin,
}: Props) {
  const isEmailInvalid = !formData.email || !isValidEmail(formData.email);
  return (
    <section className={styles.container}>
      <div>
        <div>
          <div>
            <h1>{title}</h1>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); callback(); }}>
            <div>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={styles.input}
                aria-describedby={error ? 'form-error' : undefined}
              />
            </div>
            {isLogin && (
              <div>
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  name="password"
                  placeholder="************"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className={styles.input}
                  aria-describedby={error ? 'form-error' : undefined}
                />
              </div>
            )}
            {error && <p id="form-error" className={styles.error} role="alert">Error: {error.message}</p>}
            <Button type="submit" disabled={isEmailInvalid}>
              {buttonText}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
