import Link from 'next/link';
import { ArrowUpRight, Clock3, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ContactForm } from '@/components/contact-form';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { getStorefrontSettings } from '@/lib/site-settings';
import { whatsappLink } from '@/lib/whatsapp-enquiry';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const settings = await getStorefrontSettings();
  const whatsappUrl = whatsappLink(
    settings?.whatsappNumber ?? '',
    'Hi Sudar Oli, I have a question about your dry fish products.',
  );

  return (
    <>
      <SiteHeader />
      <main className="contact-page">
        <div className="wrap contact-wrap">
          <p className="contact-breadcrumb"><Link href="/">Home</Link><span>/</span>Contact</p>
          <header className="contact-hero">
            <div>
              <p className="contact-kicker">Good fish. Good conversations.</p>
              <h1>We&apos;re here to help with your order.</h1>
              <p className="contact-hero-copy">
                Ask us about the catch, pack sizes, delivery or bulk quantities. You&apos;ll
                speak directly with the Sudar Oli shop team.
              </p>
            </div>
            <div className="contact-hero-note">
              <span><MessageCircle size={20} aria-hidden="true" /></span>
              <div>
                <strong>Personal help, from our shop to you</strong>
                <p>Availability and payment are confirmed with you directly.</p>
              </div>
            </div>
          </header>

          <div className="contact-layout">
            <section className="contact-details-card" aria-labelledby="contact-details-title">
              <div className="contact-card-heading">
                <span className="contact-card-icon"><MapPin size={20} aria-hidden="true" /></span>
                <div>
                  <p className="contact-kicker">Visit or get in touch</p>
                  <h2 id="contact-details-title">Talk to the shop</h2>
                </div>
              </div>
              <div className="contact-detail-list">
                {settings?.address && (
                  <div className="contact-detail">
                    <MapPin size={17} aria-hidden="true" />
                    <div>
                      <span>Our location</span>
                      {settings.mapUrl
                        ? <a href={settings.mapUrl} target="_blank" rel="noreferrer">{settings.address}</a>
                        : <p>{settings.address}</p>}
                    </div>
                  </div>
                )}
                {settings?.phoneNumbers.map((phone) => (
                  <div className="contact-detail" key={phone}>
                    <Phone size={17} aria-hidden="true" />
                    <div><span>Call us</span><a href={`tel:${phone.replace(/\D/g, '')}`}>{phone}</a></div>
                  </div>
                ))}
                {settings?.email && (
                  <div className="contact-detail">
                    <Mail size={17} aria-hidden="true" />
                    <div><span>Email</span><a href={`mailto:${settings.email}`}>{settings.email}</a></div>
                  </div>
                )}
                {settings?.hours && (
                  <div className="contact-detail">
                    <Clock3 size={17} aria-hidden="true" />
                    <div><span>Shop hours</span><p>{settings.hours}</p></div>
                  </div>
                )}
                {!settings?.address && !settings?.phoneNumbers.length && !settings?.email && !settings?.hours && (
                  <p className="contact-detail-empty">
                    Our contact details are being updated. Send us a message using the form
                    and we&apos;ll get back to you.
                  </p>
                )}
              </div>
              {whatsappUrl && (
                <a className="contact-whatsapp-link" href={whatsappUrl} target="_blank" rel="noreferrer">
                  <MessageCircle size={18} aria-hidden="true" />
                  Message us on WhatsApp
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              )}
              <div className="contact-bulk-callout">
                <strong>Buying for a business?</strong>
                <p>Tell us what you need and we&apos;ll prepare a wholesale quote.</p>
                <Link href="/bulk-order">Explore bulk orders <ArrowUpRight size={15} aria-hidden="true" /></Link>
              </div>
            </section>

            <section className="contact-form-card" aria-labelledby="contact-form-title">
              <div className="contact-card-heading">
                <span className="contact-card-icon"><Mail size={20} aria-hidden="true" /></span>
                <div>
                  <p className="contact-kicker">We&apos;ll be in touch</p>
                  <h2 id="contact-form-title">Send us a message</h2>
                </div>
              </div>
              <ContactForm />
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
