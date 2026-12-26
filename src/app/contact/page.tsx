import Link from 'next/link';
import { PublicNavbar, ContactInfoBar } from '@/components/public/navbar';
import { Footer } from '@/components/public/footer';
import { Phone, Mail, MapPin, Clock, MessageSquare } from 'lucide-react';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const TEACHER_CONTACT = {
  phone: '8777567597',
  email: 'souravgunin10@gmail.com',
  address: 'Tentulia-Hakimpur Road, Tentulia, North 24 Pgs, WB, 743286',
  hours: 'Mon–Sat, 9:00 AM – 9:00 PM',
};

export default function ContactPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <ContactInfoBar />
      <PublicNavbar />

      <main>
        <section className="pt-8 pb-16 lg:pt-12 lg:pb-24">
          <div className="section-container">
            <div className="relative overflow-hidden rounded-3xl bg-navy text-white p-8 sm:p-12 mb-12 shadow-elevated">
              <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.06]" />
              <div className="relative max-w-2xl">
                <nav className="flex items-center gap-2 text-xs sm:text-sm text-white/70 mb-5">
                  <Link href="/" className="hover:text-lime transition-colors">Home</Link>
                  <span>/</span>
                  <span className="text-lime font-semibold">Contact</span>
                </nav>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-skycyan text-xs font-bold uppercase tracking-wider mb-4">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Admissions &amp; Support
                </div>
                <h1 className="heading-xl text-white mb-4">Get in Touch</h1>
                <p className="text-white/80 text-base sm:text-lg leading-relaxed">
                  Have questions about our courses, batches, or admission? Reach out to us and we&apos;ll be happy to help.
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
                <ContactCard
                  title="Phone"
                  icon={<Phone className="h-5 w-5" />}
                  value={TEACHER_CONTACT.phone}
                />
                <ContactCard
                  title="Email"
                  icon={<Mail className="h-5 w-5" />}
                  value={TEACHER_CONTACT.email}
                />
                <ContactCard
                  title="Address"
                  icon={<MapPin className="h-5 w-5" />}
                  value={TEACHER_CONTACT.address}
                />
                <ContactCard
                  title="Office Hours"
                  icon={<Clock className="h-5 w-5" />}
                  value={TEACHER_CONTACT.hours}
                />
              </div>

              <div className="lg:col-span-7 bg-white rounded-3xl border border-border/80 shadow-card p-7 sm:p-9">
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-navy mb-6">Send us a message</h3>
                <form className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-navy mb-1.5">Full Name</label>
                    <input type="text" className="input" placeholder="Enter your name" />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-navy mb-1.5">Email Address</label>
                      <input type="email" className="input" placeholder="Enter your email" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy mb-1.5">Phone Number</label>
                      <input type="tel" className="input" placeholder="Enter your phone" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-navy mb-1.5">Message</label>
                    <textarea
                      className="flex min-h-[130px] w-full rounded-xl border border-input bg-white px-3.5 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-primary resize-none transition-all"
                      placeholder="How can we help you?"
                    />
                  </div>
                  <button className="btn-primary w-full h-12 text-base">Send Message</button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function ContactCard({ title, icon, value }: { title: string; icon: React.ReactNode; value: string }) {
  return (
    <div className="bg-white rounded-2xl border border-border/80 p-5 shadow-card flex items-start gap-4">
      <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <h4 className="font-heading font-bold text-navy text-sm mb-1">{title}</h4>
        <p className="text-muted-foreground text-sm break-words">{value}</p>
      </div>
    </div>
  );
}
