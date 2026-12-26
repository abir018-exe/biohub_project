import { Microscope, Medal, Users, Clock, Video, BookOpen, ShieldCheck, Award, GraduationCap } from 'lucide-react';

export function TeacherSection() {
  return (
    <section className="py-16 lg:py-24 relative overflow-hidden">
      <div className="relative section-container">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 relative animate-in">
            <div className="relative rounded-3xl overflow-hidden border border-border shadow-elevated bg-white">
              <img
                src="/images/sourav-gunin.webp"
                alt="Sourav Gunin"
                className="w-full aspect-[4/3] sm:aspect-[4/5] lg:aspect-auto lg:h-[460px] max-h-[65dvh] object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-lime flex items-center justify-center text-navy shrink-0">
                    <Microscope className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-heading font-bold text-white text-lg">Sourav Gunin</p>
                    <p className="text-white/80 text-xs sm:text-sm">
                      B.Sc Zoology(1st Class), M.Sc Zoology(1st Class), B.Ed(1st Class), CTET qualified, M.Ed(Appearing)
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="hidden sm:flex absolute -top-4 -right-4 bg-white rounded-2xl p-4 border border-border shadow-elevated items-center gap-3 animate-float">
              <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center text-primary">
                <Medal className="w-5 h-5" />
              </div>
              <div>
                <p className="font-heading font-extrabold text-navy leading-none">92%</p>
                <p className="text-xs text-muted-foreground mt-0.5">Selection Rate</p>
              </div>
            </div>
            <div className="hidden sm:flex absolute -bottom-4 -right-4 bg-navy text-white rounded-2xl p-4 border border-white/10 shadow-elevated items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-lime/15 flex items-center justify-center text-lime">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="font-heading font-extrabold text-white leading-none">500+</p>
                <p className="text-xs text-white/75 mt-0.5">Students Mentored</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 animate-in delay-200">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light text-primary text-xs font-bold uppercase tracking-wider mb-4">
              <GraduationCap className="w-3.5 h-3.5" />
              Meet Your Mentor
            </div>
            <h2 className="heading-lg text-navy mb-2">Sourav Gunin</h2>
            <p className="text-primary font-semibold text-sm mb-4">
              B.Sc Zoology(1st Class), M.Sc Zoology(1st Class), B.Ed(1st Class), CTET qualified, M.Ed(Appearing) · 10 Years Teaching Experience
            </p>
            <p className="text-muted-foreground text-base sm:text-lg leading-relaxed mb-8 max-w-2xl">
              Premium Biology coaching for Classes 9-12 and Competitive Exams Preparation(JENPUS,NEET,CUET), Graduation with Zoology. Online &amp; offline batches with chapter-wise learning, AI-powered mock tests, and 1:1 personalized mentorship.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { icon: Video, title: 'Live & Recorded Classes', desc: 'Online and offline batch options with unlimited replay access' },
                { icon: BookOpen, title: 'Chapter-wise Materials', desc: 'PPTs, notes and video lectures organized by topic & difficulty' },
                { icon: ShieldCheck, title: 'Mock Tests & Analytics', desc: 'NEET-style practice with detailed performance tracking' },
                { icon: Award, title: 'Personalized Mentorship', desc: 'One-on-one doubt clearing and customized study roadmaps' },
              ].map((feature) => (
                <div key={feature.title} className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-border/80 shadow-card hover:border-primary/30 transition-all duration-200">
                  <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0">
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-heading font-bold text-sm text-navy">{feature.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
