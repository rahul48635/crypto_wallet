"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { LazyHeroCoins } from "@/components/three/LazyScenes"
import {
  ArrowRight,
  TrendingUp,
  Shield,
  Zap,
  Wallet,
  
  EclipseIcon as Ethereum,
} from "lucide-react"

// Static placeholder figures for the landing page (not live market data).
const cryptoData = [
  {
    id: "bitcoin",
    name: "Bitcoin",
    symbol: "BTC",
    price: 97250.4,
    change: 2.1,
    link: "https://coinmarketcap.com/currencies/bitcoin/",
    icon: (
      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 flex items-center justify-center text-white font-bold">
        ₿
      </div>
    ),
  },
  {
    id: "ethereum",
    name: "Ethereum",
    symbol: "ETH",
    price: 3521.75,
    change: -1.2,
    icon: <Ethereum className="w-8 h-8 text-purple-500" />,
    link: "https://coinmarketcap.com/currencies/ethereum/"
  },
  {
    id: "solana",
    name: "Solana",
    symbol: "SOL",
    price: 142.33,
    change: 5.7,
    link: "https://coinmarketcap.com/currencies/solana/",
    icon: (
      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold">
        S
      </div>
    ),
  },
]

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200, damping: 24 } },
}
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } }

export default function HomePage() {
  const reducedMotion = useReducedMotion() ?? false
  // Starts empty so the server-rendered HTML matches the first browser render; the clock fills in after hydration.
  const [currentTime, setCurrentTime] = useState<Date | null>(null)

  useEffect(() => {
    const tick = () => setCurrentTime(new Date())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  
  }, [])
  

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 text-gray-900 dark:text-gray-100">
      

      <main>
        <section className="container mx-auto px-4 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <motion.div className="space-y-6" variants={stagger} initial="hidden" animate="show">
              <motion.div variants={fadeUp} className="inline-block px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 text-sm font-medium">
                Secure Crypto Management
              </motion.div>
              <motion.h1 variants={fadeUp} className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                Your Gateway to the{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
                  Crypto World
                </span>
              </motion.h1>
              <motion.p variants={fadeUp} className="text-lg text-gray-600 dark:text-gray-300">
                Manage, trade, and grow your cryptocurrency portfolio with our secure and intuitive wallet platform. Solana, Ethereum and Bitcoin in one place.
              </motion.p>
              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/wallet"
                  className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors flex items-center justify-center space-x-2"
                >
                  <span>Go to Wallet</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button className="px-6 py-3 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 font-medium transition-colors">
                  Learn More
                </button>
              </motion.div>
            </motion.div>
            <motion.div
              className="relative"
              initial={{ opacity: 0, scale: 0.92, rotate: 2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 120, damping: 18, delay: 0.2 }}
            >
              <div className="h-52 md:h-64 -mb-6 relative z-10">
                <LazyHeroCoins reducedMotion={reducedMotion} />
              </div>
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-3xl blur-3xl"></div>
              <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 md:p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-semibold">Portfolio Value</h3>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{currentTime?.toLocaleTimeString() ?? "\u00a0"}</div>
                </div>
                <div className="mb-6">
                  <div className="text-3xl font-bold">$12,345.67</div>
                  <div className="flex items-center text-green-500 text-sm font-medium">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    +3.2% today
                  </div>
                </div>
                <div className="space-y-4">
                  {cryptoData.map((crypto, i) => (
                    <motion.a
                      href={crypto.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                      key={crypto.id}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                      whileHover={{ x: 4 }}
                    >

                    <div
                      key={crypto.id}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                      >
                      <div className="flex items-center space-x-3">
                        {crypto.icon}
                          <div className="font-medium">{crypto.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{crypto.symbol}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">${crypto.price.toLocaleString()}</div>
                        <div className={`text-sm ${crypto.change >= 0 ? "text-green-500" : "text-red-500"}`}>
                          {crypto.change >= 0 ? "+" : ""}
                          {crypto.change}%
                        </div>
                      </div>
                    </div>
                      </motion.a>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16 md:py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose CryptoVault?</h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Our platform offers everything you need to safely manage and grow your cryptocurrency investments.
            </p>
          </div>

          <motion.div
            className="grid md:grid-cols-3 gap-8"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
          >
            <motion.div variants={fadeUp} whileHover={{ y: -6 }} className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold mb-2">Bank-Grade Security</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Your assets are protected with industry-leading security measures and encryption protocols.
              </p>
            </motion.div>

            <motion.div variants={fadeUp} whileHover={{ y: -6 }} className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="w-12 h-12 rounded-lg bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-xl font-bold mb-2">Lightning Fast Trades</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Execute trades instantly with our high-performance trading engine and low latency connections.
              </p>
            </motion.div>

            <motion.div variants={fadeUp} whileHover={{ y: -6 }} className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/50 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-xl font-bold mb-2">Advanced Analytics</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Make informed decisions with real-time market data, charts, and personalized insights.
              </p>
            </motion.div>
          </motion.div>
        </section>

        <section className="bg-gray-50 dark:bg-gray-800/50 py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Latest Market Trends</h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Stay updated with real-time cryptocurrency market data and trends.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="grid grid-cols-3 md:grid-cols-5 divide-x divide-gray-200 dark:divide-gray-700">
                <div className="col-span-3 p-6">
                  <h3 className="text-xl font-bold mb-4">Market Overview</h3>
                  <div className="aspect-video bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <p className="text-gray-500 dark:text-gray-400">Chart Visualization</p>
                  </div>
                </div>

                <div className="col-span-2 p-6 space-y-6">
                  <h3 className="text-xl font-bold">Top Performers</h3>

                  <div className="space-y-4">
                    {cryptoData.map((crypto) => (
                      <a href={crypto.link} target="_blank" rel="noopener noreferrer" className="block" key={crypto.id}> 

                      <div key={crypto.id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {crypto.icon}
                          <div>
                            <div className="font-medium">{crypto.name}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">{crypto.symbol}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">${crypto.price.toLocaleString()}</div>
                          <div className={`text-sm ${crypto.change >= 0 ? "text-green-500" : "text-red-500"}`}>
                            {crypto.change >= 0 ? "+" : ""}
                            {crypto.change}%
                          </div>
                        </div>
                      </div>
                      </ a>
                    ))}
                  </div>

                  <button className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium transition-colors">
                    View All Markets
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16 md:py-24">
          <motion.div
            className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-8 md:p-12"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ type: "spring", stiffness: 140, damping: 20 }}
          >
            <div className="max-w-3xl mx-auto text-center text-white">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Start Your Crypto Journey?</h2>
              <p className="text-lg mb-8 opacity-90">
                Join thousands of users who trust CryptoVault for their cryptocurrency management needs.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/wallet"
                  className="px-6 py-3 rounded-lg bg-white text-blue-600 font-medium hover:bg-gray-100 transition-colors flex items-center justify-center space-x-2"
                >
                  <span>Go to Wallet</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button className="px-6 py-3 rounded-lg border border-white/30 hover:bg-white/10 font-medium transition-colors">
                  Learn More
                </button>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold">CryptoVault</span>
            </div>

            <div className="flex space-x-6">
              <a
                href="#"
                className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                Terms
              </a>
              <a
                href="#"
                className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                Privacy
              </a>
              <a
                href="#"
                className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                Support
              </a>
            </div>
          </div>

          <div className="mt-6 text-center md:text-left text-sm text-gray-500 dark:text-gray-400">
            &copy; {new Date().getFullYear()} CryptoVault. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}

