import { submitForm } from '@/lib/submit-form';
export default submitForm('contact');
export const config = { api: { bodyParser: { sizeLimit: '32kb' } } };
