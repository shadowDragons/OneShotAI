import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'AI一拍通隐私政策',
  description: '了解我们如何收集、使用和保护您的个人信息',
}

export default function PrivacyPolicy() {
  return (
    <div className='py-12'>
      <h1 className='mb-6 text-2xl font-bold text-[#0f172a]'>AI一拍通隐私政策</h1>

      <div className='space-y-8 text-[#0f172a]'>
        <section>
          <h2 className='mb-4 text-xl'>引言</h2>
          <p>
            欢迎使用AI一拍通，这是一款让您通过拍照提问，利用AI模型识别图片内容并提供解答的应用。在AI一拍通，您的隐私对我们至关重要，本隐私政策概述了我们在您使用我们的服务时如何收集、使用和保护您的个人信息。
          </p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>信息收集与使用</h2>
          <p>我们收集以下类型的数据以提供服务：</p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>用户提交的图像</h2>
          <p>
            <strong>我们收集的内容：</strong> 您通过应用拍摄或从相册选择的图片，以及您可能标注的重点区域。这些图片可能包含人脸数据。
          </p>
          <p>
            <strong>目的：</strong> 用于AI分析和提供回答。您的图片会临时用于处理，完成分析后仅存储于用户自己的设备上。对于包含人脸的图片数据：
          </p>
          <ul className='list-disc pl-6 mt-2'>
            <li>仅用于传输给AI接口生成图像</li>
            <li>除了必要的AI第三方接口外，不会与其他第三方共享</li>
            <li>处理完成后仅存储于用户自己的设备上</li>
            <li>不会用于其他商业用途</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>使用详情</h2>
          <p>
            <strong>我们收集的内容：</strong> 关于您如何使用AI一拍通的信息，包括您选择的功能类型、对话历史和与应用的交互情况。
          </p>
          <p>
            <strong>目的：</strong> 提供服务、改进我们的功能，以及个性化您的体验。
          </p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>会员订阅数据</h2>
          <p>
            <strong>我们收集的内容：</strong> 如果您选择订阅会员，我们会收集必要的支付和订阅信息。
          </p>
          <p>
            <strong>目的：</strong> 处理订阅交易、提供会员权益，以及管理订阅状态。
          </p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>数据存储方式</h2>
          <p>
            我们使用安全的云存储服务来存储最少量的用户数据，这些数据用于身份验证和订阅管理。我们不会永久存储您上传的图片，这些图片仅在处理过程中临时使用。生成的结果（如文本回答或生成的图片）会存储在您的设备上，您可以选择是否保存它们。
          </p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>数据共享与第三方</h2>
          <p>我们不会将您的个人信息出售给第三方。但是，我们确实使用以下第三方服务：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>AI模型API: 用于处理图像和生成回答（如GPT-4o、Claude等）</li>
            <li>RevenueCat: 用于管理会员订阅和支付</li>
            <li>App Store/Google Play: 用于处理应用内购买</li>
          </ul>
          <p>这些服务各自有其隐私政策，规定了他们如何处理您的数据。</p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>您的权利</h2>
          <p>您有权：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>访问我们持有的关于您的个人信息</li>
            <li>要求删除您的个人信息</li>
            <li>随时取消您的会员订阅</li>
            <li>选择不接收我们未来的任何通讯</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>本政策的变更</h2>
          <p>我们可能不时更新我们的隐私政策。我们将通过在本页面上发布新的隐私政策来通知您任何变更。</p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>联系我们</h2>
          <p>
            如果您对本隐私政策有任何疑问，请通过以下方式联系我们： <span className='text-blue-600'>privacy@aiyipaitong.com</span>
          </p>
        </section>
      </div>
    </div>
  )
}
