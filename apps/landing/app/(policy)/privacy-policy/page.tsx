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
          <p>您拍摄或选择照片后，应用会先在设备上显示预览。只有在您确认发送后，应用才会将用于分析的照片发给配置的 AI 网关及其模型服务。继续同一会话时，应用可能会附上该图片。</p>
          <p>照片可能包含人脸、证件或其他私人信息。请在上传前确认您有权提交相关内容，并移除无需识别的信息。</p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>使用详情</h2>
          <p>应用会将您提交的问题及近期对话发给 AI 服务，用于生成回答。</p>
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
          <p>聊天记录保存在设备的本地数据库。用于分析的图片存放在应用缓存中，可能由设备清理。您可以在历史记录中删除会话及其关联的本地图片。</p>
          <p>删除设备上的记录不会删除 AI 网关或模型服务已接收的数据。服务端的数据保留时间及删除方式由具体部署和模型服务决定，使用前请查阅服务运营方提供的说明。</p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>数据共享与第三方</h2>
          <p>我们不会将您的个人信息出售给第三方。但是，我们确实使用以下第三方服务：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>所配置的 AI 网关及模型服务：用于处理照片和生成回答</li>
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
