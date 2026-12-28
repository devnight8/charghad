import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';
import { fetchPageContent } from '@/lib/page-content-api';
import { ContactUsClient } from './ContactUsClient';

export const revalidate = 3600;

export default async function ContactUsPage() {
  const content = await fetchPageContent('contact-us');
  return (
    <>
      <StorefrontEditLink kind="page" slug="contact-us" />
      <ContactUsClient content={content} />
    </>
  );
}
