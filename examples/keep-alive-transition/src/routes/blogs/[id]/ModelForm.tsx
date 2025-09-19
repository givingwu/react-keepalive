import { PlusOutlined } from '@ant-design/icons';
import {
  ProForm,
  ProFormDependency,
  type ProFormInstance,
  ProFormRadio,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { Button, Form, Tag } from 'antd';
import React, { useCallback, useRef, useState } from 'react';

const t = (s: string) => s;

export const ModelForm = <
  T extends { id: number; title: string; content: string },
>({
  initialValues,
  readonly = false,
}: {
  initialValues?: T;
  businessType: string;
  readonly?: boolean;
}) => {
  const isEdit = !!initialValues?.id;
  const formRef = useRef<ProFormInstance<T>>(undefined);

  console.log('formRef : ', formRef);

  const handleSaveOrUpdate = useCallback(async (values: T) => {
    console.log('handleSaveOrUpdate', values);
  }, []);

  const handleFinish = useCallback(
    async (values: T) => {
      handleSaveOrUpdate(values);
    },
    [handleSaveOrUpdate],
  );

  const handleSaveAndTest = useCallback(async () => {
    await formRef.current?.validateFields();

    handleSaveOrUpdate(formRef.current?.getFieldsValue() as T);
  }, [handleSaveOrUpdate]);

  const [keyWordTags, setKeyWordTags] = useState<string[]>([]);

  const [form] = Form.useForm();

  Form.useWatch('content', formRef.current as unknown as ProFormInstance<T>);

  return (
    <ProForm<T>
      style={{ maxWidth: 600, margin: '0 auto' }}
      readonly={readonly}
      requiredMark={!readonly}
      layout={readonly ? 'horizontal' : 'vertical'}
      initialValues={{
        content: 'Blog 1 content',
        ...initialValues,
      }}
      form={form}
      onFinish={handleFinish}
      submitter={
        readonly
          ? false
          : {
              render: (props, doms) => {
                return [
                  ...doms.reverse(),
                  <Button key="save-test" onClick={handleSaveAndTest}>
                    {t('Common.saveAndTest')}
                  </Button>,
                ];
              },
            }
      }
      className="[&_.ant-form-item]:w-full"
    >
      <ProFormSelect<string>
        name="businessType"
        label={t('Check.SemanticPoint.businessType')}
        readonly
        required
        rules={[
          {
            required: true,
            message: t('Check.SemanticPoint.pleaseSelectBusinessType'),
          },
        ]}
        options={[
          {
            label: t('Common.general'),
            value: 'general',
          },
          {
            label: t('Common.collection'),
            value: 'collection',
          },
          {
            label: t('Common.market'),
            value: 'telemarketing',
          },
          {
            label: t('Common.customer'),
            value: 'customerService',
          },
          {
            label: t('Common.maintenance'),
            value: 'customerMaintenanceStaff',
          },
        ]}
        placeholder={t('Check.SemanticPoint.pleaseSelectBusinessType')}
      />
      <ProFormText
        name="title"
        label={t('Check.SemanticPoint.semanticPointName')}
        fieldProps={{
          maxLength: 50,
          showCount: true,
        }}
        rules={[
          {
            required: true,
            message: t('Check.SemanticPoint.pleaseInputSemanticPointName'),
          },
          {
            max: 50,
            message: t('Check.SemanticPoint.semanticPointNameTooLong'),
          },
        ]}
        placeholder={t(
          'Check.SemanticPoint.pleaseInputSemanticPointNameNoChat',
        )}
      />
      <ProFormDependency<T> name={['businessType']}>
        {({ businessType }) => {
          return (
            <>
              {businessType === 'collection' && (
                <ProFormSelect
                  fieldProps={{
                    mode: 'multiple',
                  }}
                  name="relations"
                  label={t('Check.ManualReview.relation')}
                />
              )}
              {businessType === 'collection' && (
                <ProFormSelect
                  fieldProps={{
                    mode: 'multiple',
                  }}
                  name="businessGroups"
                  label={t('Check.QualityResult.businessGroup')}
                />
              )}
            </>
          );
        }}
      </ProFormDependency>
      <ProFormRadio.Group
        disabled={isEdit}
        name="content"
        label={t('Check.SemanticPoint.semanticPointType')}
        rules={[{ required: true }]}
        options={[
          {
            label: 'AI',
            value: 'AI',
          },
          {
            label: t('Common.keywords'),
            value: 'keywords',
          },
          {
            label: t('Check.SemanticPoint.regular'),
            value: 'regular',
          },
        ]}
        placeholder={t('Check.SemanticPoint.pleaseSelectSemanticPointType')}
      />

      <ProFormDependency<T> name={['content']}>
        {({ content }) => {
          const placeholderStrategies: Record<string, string> = {
            AI: t('Check.SemanticPoint.pleaseInputSemanticPointDetail'),
            keywords: t('Check.SemanticPoint.pleaseInputSemanticKeywords'),
            regular: t('Check.SemanticPoint.pleaseInputSemanticRegex'),
          };
          const placeholder = placeholderStrategies[content as string];

          return (
            <>
              <div className="flex items-end gap-2 w-full">
                <ProFormTextArea
                  fieldProps={{
                    autoSize: true,
                    rows: 4,
                    maxLength: 5000,
                    showCount: true,
                    style: {
                      minHeight: 120,
                      flex: 1,
                    },
                  }}
                  name="content"
                  label={t('Check.SemanticPoint.semanticPointDetail')}
                  rules={[
                    {
                      required:
                        content === 'keywords' ? keyWordTags.length <= 0 : true,
                    },
                    {
                      max: 5000,
                      message: t(
                        'Check.SemanticPoint.semanticPointDetailTooLong',
                      ),
                    },
                  ]}
                  placeholder={placeholder}
                />
                {content === 'keywords' && (
                  <Button
                    className="mb-6"
                    disabled={!form.getFieldValue('semanticDetails')}
                    onClick={() => {
                      setKeyWordTags(prev => {
                        return [...prev, form.getFieldValue('semanticDetails')];
                      });
                      form.resetFields(['semanticDetails']);
                    }}
                    icon={<PlusOutlined />}
                  >
                    {t('Common.add')}
                  </Button>
                )}
              </div>
              {content === 'keywords' && (
                <div className="mb-4">
                  {keyWordTags.map((item, index) => {
                    return (
                      <Tag
                        closable={true}
                        onClose={() => {
                          const newTags = keyWordTags.filter(
                            tag => tag !== item,
                          );
                          setKeyWordTags(newTags);
                        }}
                        key={item + String(index)}
                      >
                        {item}
                      </Tag>
                    );
                  })}
                </div>
              )}
            </>
          );
        }}
      </ProFormDependency>

      <ProFormDependency<T> name={['content']}>
        {({ content }) => {
          if (content !== 'regular') {
            return null;
          }

          return (
            <ProFormTextArea
              fieldProps={{
                autoSize: true,
                rows: 4,
                maxLength: 1000,
                showCount: true,
                style: {
                  minHeight: 120,
                },
              }}
              name="content"
              label={t('Check.SemanticPoint.semanticPointExclude')}
              tooltip={t('Check.SemanticPoint.semanticPointExcludeTooltip')}
              rules={[
                {
                  max: 1000,
                  message: t('Check.SemanticPoint.semanticPointDetailTooLong'),
                },
              ]}
              placeholder={t(
                'Check.SemanticPoint.pleaseInputSemanticPointExclude',
              )}
            />
          );
        }}
      </ProFormDependency>

      <ProFormRadio.Group
        name="content"
        label={t('Check.SemanticPoint.semanticPointObject')}
        rules={[
          {
            required: true,
            message: t('Check.SemanticPoint.pleaseSelectSemanticPointObject'),
          },
        ]}
        options={[
          {
            label: t('Check.SemanticPoint.seatOnly'),
            value: 'seatOnly',
          },
          {
            label: t('Check.SemanticPoint.clientOnly'),
            value: 'clientOnly',
          },
          {
            label: t('Check.SemanticPoint.seatOrClient'),
            value: 'seatOrClient',
          },
        ]}
        placeholder={t('Check.SemanticPoint.pleaseSelectSemanticPointObject')}
      />
    </ProForm>
  );
};

export default React.memo(ModelForm);
