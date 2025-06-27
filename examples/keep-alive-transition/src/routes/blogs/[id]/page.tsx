import { Link, useParams } from "react-router-dom";
import { blogs } from "../data";
import { memo } from "react";
import { PageContainer, ProCard } from "@ant-design/pro-components";
import ModelForm from "./ModelForm";

export default memo(function BlogDetailPage() {
	const { id } = useParams();
	console.log('BlogDetailPage render : ', id);

	return (
		<PageContainer title="BlogDetailPage" subTitle="Welcome to BlogDetailPage">
			<div className="flex justify-between items-center">
				<h1>BlogDetailPage {id}</h1>
				<Link className="text-blue-500" to="/blogs">
					Back to blogs
				</Link>
			</div>
			<div>
				<p>{blogs.find((blog) => blog.id === Number(id))?.content}</p>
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
						title: "Blog 1",
						content: "Blog 1 content",
					}}
					businessType={"collect"}
				/>
			</ProCard>
		</PageContainer>
	);
})