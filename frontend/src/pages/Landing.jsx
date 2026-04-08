import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Brain, Camera, Zap, FileDown, Shield, Users,
  ChevronRight, Star, CheckCircle, Sparkles
} from 'lucide-react'
import { Navbar } from '../components/layout'

const features = [
  {
    icon: Users,
    title: 'Easy Registration',
    desc: 'Students register once with a selfie. Multi-angle support for higher accuracy.',
    color: 'from-blue-500 to-indigo-600',
  },
  {
    icon: Camera,
    title: 'Group Photo Capture',
    desc: 'Take one group photo. AI detects every face in the classroom automatically.',
    color: 'from-violet-500 to-purple-600',
  },
  {
    icon: Brain,
    title: 'AI Face Recognition',
    desc: 'VGG-Face deep learning model with cosine similarity matching — 99% accuracy.',
    color: 'from-indigo-500 to-primary-600',
  },
  {
    icon: FileDown,
    title: 'Export Reports',
    desc: 'Download attendance as Excel or color-coded PDF reports in seconds.',
    color: 'from-emerald-500 to-green-600',
  },
]

const stats = [
  { value: '99%', label: 'Recognition Accuracy' },
  { value: '<3s', label: 'Processing Time' },
  { value: '∞', label: 'Student Capacity' },
  { value: '24/7', label: 'Availability' },
]

const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.1 } } },
  item: { hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } } },
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 overflow-hidden">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-28 pb-20 px-4 overflow-hidden">
        {/* Animated background orbs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-20 -left-20 w-96 h-96 bg-primary-400 rounded-full filter blur-3xl opacity-20"
          />
          <motion.div
            animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            className="absolute -top-10 right-1/4 w-80 h-80 bg-secondary-400 rounded-full filter blur-3xl opacity-20"
          />
          <motion.div
            animate={{ y: [0, -30, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="absolute bottom-0 right-0 w-72 h-72 bg-violet-400 rounded-full filter blur-3xl opacity-15"
          />
        </div>

        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary-50 border border-primary-200 rounded-full text-sm text-primary-700 font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              Powered by Deep Learning
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl sm:text-6xl md:text-7xl font-heading font-black leading-none mb-6"
          >
            Attendance{' '}
            <span className="text-gradient block sm:inline">Reinvented</span>
            <br className="hidden sm:block" />
            <span className="text-gray-800 dark:text-white text-4xl sm:text-5xl md:text-6xl">with AI</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto mb-10"
          >
            One group photo is all it takes. AttendAI automatically identifies every student
            using state-of-the-art face recognition — no roll calls, no manual entry.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap gap-4 justify-center"
          >
            <Link to="/faculty/login" className="btn-primary text-base px-7 py-3.5 shadow-lg">
              Faculty Login <ChevronRight className="w-4 h-4" />
            </Link>
            <Link to="/student/register" className="btn-secondary text-base px-7 py-3.5">
              Student Sign Up
            </Link>
          </motion.div>
        </div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="relative max-w-3xl mx-auto mt-16 grid grid-cols-2 sm:grid-cols-4 gap-px bg-primary-100 rounded-2xl overflow-hidden shadow-lg"
        >
          {stats.map(({ value, label }) => (
            <div key={label} className="bg-white dark:bg-gray-900 px-6 py-5 text-center">
              <p className="text-2xl font-heading font-black text-gradient">{value}</p>
              <p className="text-xs text-gray-400 mt-1">{label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-gradient-soft dark:bg-gray-900/50">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-4xl font-heading font-black text-gray-900 dark:text-white mb-4">
              Everything You Need
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              From registration to reporting — a complete end-to-end attendance management system.
            </p>
          </motion.div>

          <motion.div
            variants={stagger.container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {features.map(({ icon: Icon, title, desc, color }) => (
              <motion.div
                key={title}
                variants={stagger.item}
                className="card hover:shadow-card-hover group transition-all duration-300 hover:-translate-y-1"
              >
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 shadow-md group-hover:scale-110 transition-transform`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-heading font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-4xl font-heading font-black text-gray-900 dark:text-white mb-4">
              How It Works
            </h2>
          </motion.div>

          <div className="space-y-6">
            {[
              { step: '01', title: 'Students Register', desc: 'Upload a selfie or use the webcam. AI extracts your face embedding instantly.', color: 'text-indigo-600' },
              { step: '02', title: 'Faculty Takes Attendance', desc: 'Snap a group photo of the class. Upload it to the system.', color: 'text-violet-600' },
              { step: '03', title: 'AI Processes the Photo', desc: 'Celery worker detects all faces, matches against registered students via cosine similarity.', color: 'text-purple-600' },
              { step: '04', title: 'Results & Reports', desc: 'View real-time results, override if needed, notify absent students, export Excel/PDF.', color: 'text-fuchsia-600' },
            ].map(({ step, title, desc, color }, i) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-6 card"
              >
                <span className={`text-5xl font-heading font-black ${color} opacity-30 w-16 flex-shrink-0`}>{step}</span>
                <div>
                  <h3 className="font-heading font-bold text-gray-900 dark:text-white text-lg mb-1">{title}</h3>
                  <p className="text-gray-500">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center bg-gradient-to-br from-primary-600 to-secondary-600 rounded-3xl p-12 shadow-glow"
        >
          <h2 className="text-3xl font-heading font-black text-white mb-3">Ready to Transform Attendance?</h2>
          <p className="text-primary-200 mb-8">Join thousands of educators already saving hours every week.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/faculty/register" className="px-7 py-3.5 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-colors shadow-md">
              Register as Faculty
            </Link>
            <Link to="/student/register" className="px-7 py-3.5 bg-primary-500/30 text-white border border-white/30 font-bold rounded-xl hover:bg-primary-500/50 transition-colors">
              Register as Student
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4 text-center text-sm text-gray-400">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Brain className="w-4 h-4 text-primary-500" />
          <span className="font-heading font-bold text-primary-600">AttendAI</span>
        </div>
      </footer>
    </div>
  )
}
