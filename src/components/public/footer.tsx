'use client';

import Link from 'next/link';
import { Mail, Phone, MapPin, ArrowRight, Instagram, Youtube, MessageCircle, Facebook, Leaf, Award, BookOpen, Users } from 'lucide-react';
import { CellularLatticePattern } from '@/components/ui/bio-decorations';

const TEACHER_CONTACT = {
  phone: '877 756 7597',
  email: 'souravgunin10@gmail.com',
  address: 'Tentulia-Hakimpur Road, Tentulia, North 24 Pgs, WB, 743286',
};

const SOCIAL_LINKS = [
  { name: 'Instagram', href: '#', Icon: Instagram },
  { name: 'YouTube', href: '#', Icon: Youtube },
  { name: 'WhatsApp', href: '#', Icon: MessageCircle },
  { name: 'Facebook', href: '#', Icon: Facebook },
];

const FOOTER_LINKS = {
  Platform: ['Home', 'About', 'Courses', 'Methodology', 'Features', 'Contact'],
  Students: ['Student Login', 'Registration', 'Dashboard', 'My Courses', 'Mock Tests', 'Results'],
  Legal: ['Privacy Policy', 'Terms of Service', 'Refund Policy', 'Admission Policy'],
  Resources: ['Blog', 'FAQ', 'Study Materials', 'NEET Syllabus', 'Exam Calendar'],
};

export function Footer() {
  return (
    <footer className="relative bg-navy text-white overflow-hidden">
      <CellularLatticePattern className="absolute inset-0 text-white opacity-[0.04]" />
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-skycyan/40 to-transparent" />

      <div className="relative section-container py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8 lg:gap-10 mb-14">
          <div className="min-[420px]:col-span-2">
            <Link href="/" prefetch={false} className="inline-flex items-center gap-3.5 mb-5 group" aria-label="BioHub Home">
              <div className="w-16 h-16 rounded-2xl bg-white p-1 shadow-md overflow-hidden shrink-0">
                <img
                  src="/images/biohub-logo.jpg?v=2"
                  alt="BioHub Logo"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div>
                <span className="font-heading font-extrabold text-2xl tracking-tight text-white block leading-none">
                  BioHub
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-skycyan">
                  Biology LMS
                </span>
              </div>
            </Link>
            <p className="text-white/70 text-sm leading-relaxed max-w-xs mb-7">
              Premium Biology coaching for Classes 9-12 and Competitive Exams Preparation(JENPUS,NEET,CUET), Graduation with Zoology. Online and offline coaching with expert guidance.
            </p>
            <div className="flex gap-2.5">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center text-white/75 hover:bg-lime hover:text-navy hover:border-lime transition-all duration-200"
                  aria-label={social.name}
                >
                  <social.Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-heading font-bold text-sm uppercase tracking-wider mb-5 flex items-center gap-2 text-white">
              <Leaf className="w-4 h-4 text-lime" />
              Platform
            </h3>
            <ul className="space-y-3 text-white/70 text-sm">
              {FOOTER_LINKS.Platform.map((link) => (
                <li key={link}>
                  <Link
                    href={link === 'Home' ? '/' : `/${link.toLowerCase()}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 hover:text-lime transition-colors group"
                  >
                    <span>{link}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-heading font-bold text-sm uppercase tracking-wider mb-5 flex items-center gap-2 text-white">
              <Users className="w-4 h-4 text-skycyan" />
              Students
            </h3>
            <ul className="space-y-3 text-white/70 text-sm">
              {FOOTER_LINKS.Students.map((link) => (
                <li key={link}>
                  <Link
                    prefetch={false}
                    href={
                      link.toLowerCase().includes('login')
                        ? '/auth/login'
                        : link.toLowerCase().includes('dashboard')
                        ? '/dashboard/student'
                        : link.toLowerCase().includes('registration')
                        ? '/auth/register'
                        : link.toLowerCase().includes('courses')
                        ? '/dashboard/student'
                        : link.toLowerCase().includes('tests')
                        ? '/dashboard/student'
                        : link.toLowerCase().includes('results')
                        ? '/dashboard/student'
                        : `#${link.toLowerCase()}`
                    }
                    className="inline-flex items-center gap-1.5 hover:text-lime transition-colors group"
                  >
                    <span>{link}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-heading font-bold text-sm uppercase tracking-wider mb-5 flex items-center gap-2 text-white">
              <BookOpen className="w-4 h-4 text-lime" />
              Resources
            </h3>
            <ul className="space-y-3 text-white/70 text-sm">
              {FOOTER_LINKS.Resources.map((link) => (
                <li key={link}>
                  <Link
                    href={`/${link.toLowerCase().replace(' ', '-')}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 hover:text-lime transition-colors group"
                  >
                    <span>{link}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 md:col-span-1">
            <h3 className="font-heading font-bold text-sm uppercase tracking-wider mb-5 flex items-center gap-2 text-white">
              <Award className="w-4 h-4 text-skycyan" />
              Contact Us
            </h3>
            <ul className="space-y-4 text-white/75 text-sm">
              <li className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4 text-lime" />
                </div>
                <div>
                  <p className="font-semibold text-white">{TEACHER_CONTACT.phone}</p>
                  <p className="text-xs text-white/60">Mon-Sat, 9AM-9PM IST</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-skycyan" />
                </div>
                <p className="break-all text-white/90 text-xs sm:text-sm pt-1.5">{TEACHER_CONTACT.email}</p>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-lime" />
                </div>
                <p className="text-white/80 text-xs leading-relaxed">{TEACHER_CONTACT.address}</p>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col lg:flex-row justify-between items-center gap-4 text-xs sm:text-sm text-white/60">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <p>© {new Date().getFullYear()} BioHub Biology LMS. All rights reserved.</p>
            <div className="flex items-center gap-3">
              <Link href="/privacy-policy" prefetch={false} className="hover:text-lime transition-colors">Privacy Policy</Link>
              <span className="text-white/20">•</span>
              <Link href="/terms-of-service" prefetch={false} className="hover:text-lime transition-colors">Terms of Service</Link>
              <span className="text-white/20">•</span>
              <Link href="/refund-policy" prefetch={false} className="hover:text-lime transition-colors">Refund Policy</Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="text-lime">♥</span>
              Built for Biology students
            </span>
            <span className="text-white/20">|</span>
            <div className="flex items-center gap-1.5 text-white/75">
              <Leaf className="w-3.5 h-3.5 text-lime" />
              <span>Excellence in Education</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
