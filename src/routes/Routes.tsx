import { lazy, Suspense } from "react";
import { RouteObject } from "react-router-dom";
import Layout from "../components/Layout";
import BlogPreview from "../pages/BlogPreview";
import BlogPage from "../pages/BlogPage";
import Home from "../pages/Home";
import NotFound from "../pages/NotFound";

// The wallet pulls in the Solana, Ethereum and Bitcoin libraries, so load it only when visited.
const CryptoLayout = lazy(() =>
  import("../components/CryptoLayout").then((m) => ({ default: m.CryptoLayout })),
);

const WalletLoading = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-10 h-10 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
  </div>
);


const Routes = () => {

  const routes: RouteObject[] = [
    {
      path: "/",
      element: (
        <Layout>
          <Home />
        </Layout>
      ),
    },
    {
      path: "/wallet",
      element: (
        <Layout>
          <Suspense fallback={<WalletLoading />}>
            <CryptoLayout />
          </Suspense>
        </Layout>
      ),
    },
    {
      path: "/blogs",
      element: (
        <Layout>
          <BlogPage />
        </Layout>
      ),
    },
    {
      path: "/blogs/:blogId",
      element: (
        <Layout>
            <BlogPreview />
        </Layout>
      ),
    
    },
    {
      path: "*",
      element: (
        <Layout>
          <NotFound />
        </Layout>
      ),
    },
  ];

  return routes;
};

export default Routes;

// import { JSX } from "react";
// import { EthWallet } from "../components/eth_wallet";
// import useMnemonicCall from "../components/mnemonic";

// export interface RouteType {
//   path: string;
//   element: JSX.Element;
//   isPrivate?: boolean;  // for future protected routes
// }

// const { mnemonic }: { mnemonic: string } = useMnemonicCall();

// const routes: RouteType[] = [
//   {
//     path: "/",
//     element: <EthWallet mnemonic={mnemonic}/>,
//   },

// ];

// export default routes;
