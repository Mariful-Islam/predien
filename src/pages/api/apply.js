import { submitForm } from '@/lib/submit-form';
export default submitForm('application');
export const config = { api: { bodyParser: { sizeLimit: '32kb' } } };
