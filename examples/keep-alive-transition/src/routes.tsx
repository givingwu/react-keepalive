
import loadable from '@loadable/component';
import RootLayout from '@/routes/layout';
import Error_0 from '@/routes/error';
const Component_0 = loadable(() => import(/* webpackChunkName: "page" */ '@/routes/page'));
const Component_1 = loadable(() => import(/* webpackChunkName: "about/page" */ '@/routes/about/page'));
const Component_2 = loadable(() => import(/* webpackChunkName: "blogs/page" */ '@/routes/blogs/page'));
const Component_3 = loadable(() => import(/* webpackChunkName: "blogs/(id)/page" */ '@/routes/blogs/[id]/page'));
const Component_4 = loadable(() => import(/* webpackChunkName: "demo/page" */ '@/routes/demo/page'));
const Component_5 = loadable(() => import(/* webpackChunkName: "keepalive/layout" */ '@/routes/keepalive/layout'));
const Component_6 = loadable(() => import(/* webpackChunkName: "keepalive/page" */ '@/routes/keepalive/page'));
const Component_7 = loadable(() => import(/* webpackChunkName: "keepalive/cache/page" */ '@/routes/keepalive/cache/page'));
const Component_8 = loadable(() => import(/* webpackChunkName: "keepalive/form1/page" */ '@/routes/keepalive/form1/page'));
const Component_9 = loadable(() => import(/* webpackChunkName: "keepalive/form2/page" */ '@/routes/keepalive/form2/page'));
const Component_10 = loadable(() => import(/* webpackChunkName: "keepalive/list1/page" */ '@/routes/keepalive/list1/page'));
const Component_11 = loadable(() => import(/* webpackChunkName: "keepalive/list2/page" */ '@/routes/keepalive/list2/page'));

export const routes = [
  {
      path: '/',
      errorElement: <Error_0 />,
      element: <RootLayout />,
      children: [{
      index: true,
      element: <Component_0 />
    },{
      path: 'about',
      children: [{
      index: true,
      element: <Component_1 />
    }]
    },{
      path: 'blogs',
      children: [{
      index: true,
      element: <Component_2 />
    },{
      path: ':id',
      children: [{
      index: true,
      element: <Component_3 />
    }]
    }]
    },{
      path: 'demo',
      children: [{
      index: true,
      element: <Component_4 />
    }]
    },{
      path: 'keepalive',
      element: <Component_5 />,
      children: [{
      index: true,
      element: <Component_6 />
    },{
      path: 'cache',
      element: <Component_7 />
    },{
      path: 'form1',
      element: <Component_8 />
    },{
      path: 'form2',
      element: <Component_9 />
    },{
      path: 'list1',
      element: <Component_10 />
    },{
      path: 'list2',
      element: <Component_11 />
    }]
    }]
    }
];