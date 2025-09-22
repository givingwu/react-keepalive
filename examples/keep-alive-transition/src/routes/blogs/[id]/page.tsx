import { PageContainer, ProCard } from '@ant-design/pro-components';
import { memo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { blogs } from '../data';
import ModelForm from './ModelForm';

export default memo(function BlogDetailPage() {
  const [searchParams] = useSearchParams();
  const { id } = useParams();
  const qualityType = searchParams.get('qualityType');
  const backType = searchParams.get('backType');

  console.log('BlogDetailPage render params: ', id);
  console.log('BlogDetailPage render searchParams: ', qualityType, backType);

  return (
    <PageContainer title="BlogDetailPage" subTitle="Welcome to BlogDetailPage">
      <div className="flex justify-between items-center">
        <h1>BlogDetailPage {id}</h1>
        <Link className="text-blue-500" to="/blogs">
          Back to blogs
        </Link>
      </div>
      <div>
        <p>{blogs.find(blog => blog.id === id)?.content}</p>
      </div>

      <div className="flex gap-2">
        <input
          className="flex-1 border border-gray-300 rounded-md p-2"
          type="text"
          placeholder="Edit content"
        />
        <button className="bg-blue-500 text-white rounded-md p-2" type="button">
          Save
        </button>
      </div>
      <ProCard>
        <ModelForm
          initialValues={{
            id: 1,
            title: 'Blog 1',
            content: 'Blog 1 content',
          }}
          businessType={'collect'}
        />
      </ProCard>
    </PageContainer>
  );
});
