import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'AI一拍通服务条款',
  description: '使用我们服务的条款和条件',
}

export default function TermsOfService() {
  return (
    <div className='py-12'>
      <h1 className='mb-6 text-2xl font-bold text-[#0f172a]'>AI一拍通服务条款</h1>

      <div className='space-y-8 text-[#0f172a]'>
        <section>
          <h2 className='mb-4 text-xl'>1. 服务描述</h2>
          <p>AI一拍通提供以下服务：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>通过拍照或选择图片进行AI智能分析</li>
            <li>多种功能类型支持（学习辅导、英语学习、头像生成等）</li>
            <li>基于图像的多轮对话交互</li>
            <li>AI生成文本和图片内容</li>
            <li>会员订阅服务</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>2. 应用权限</h2>
          <p>使用AI一拍通，您需要：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>授权应用访问您的相机和相册（用于拍照和选择图片）</li>
            <li>了解我们可能需要访问网络和存储权限以提供完整服务</li>
            <li>同意通知权限用于向您发送重要的应用通知</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>3. 会员订阅</h2>
          <p>关于我们的会员订阅功能：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>提供月度订阅选项</li>
            <li>订阅将在到期时自动续费，除非您手动取消</li>
            <li>会员可享受所有功能的完整使用权限</li>
            <li>可随时在设备的应用商店设置中管理或取消订阅</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>4. 用户责任</h2>
          <p>作为用户，您同意：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>将我们的服务用于合法目的</li>
            <li>不上传或处理任何违法、侵权或不当内容</li>
            <li>不使用自动化工具与我们的服务交互</li>
            <li>不干扰服务的正常运行</li>
            <li>遵守所有适用的法律法规</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>5. 服务限制</h2>
          <p>我们保留以下权利：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>修改或终止服务的任何部分</li>
            <li>限制特定功能的使用频率或权限</li>
            <li>因违反这些条款而暂停或终止访问</li>
            <li>随时更改这些条款</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>6. 数据处理</h2>
          <p>关于您的数据：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>上传的图片仅用于AI分析，不会永久存储</li>
            <li>生成的结果（文本或图片）会存储在您的设备上</li>
            <li>我们存储最少量的用户数据用于身份验证和订阅管理</li>
            <li>您的图像数据可能会经过第三方AI服务处理</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>7. 免责声明</h2>
          <p>我们的服务以&quot;现状&quot;提供，并且我们：</p>
          <ul className='list-disc pl-6 mt-2'>
            <li>不保证服务不会中断或无错误</li>
            <li>不对AI生成内容的准确性负责</li>
            <li>不对服务的完整性或可靠性做任何保证</li>
            <li>保留随时更改或中断功能的权利</li>
          </ul>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>8. 责任限制</h2>
          <p>在法律允许的最大范围内，AI一拍通及其运营者不对因您使用服务而导致的任何直接、间接、附带、特殊、后果性或惩罚性损害承担责任。</p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>9. 条款变更</h2>
          <p>我们可能不时更新这些服务条款。我们将通过在本页面上发布新的条款来通知您任何变更。</p>
        </section>

        <section>
          <h2 className='mb-4 text-xl'>10. 联系信息</h2>
          <p>
            如果您对这些服务条款有任何疑问，请通过以下方式联系我们： <span className='text-blue-600'>support@aiyipaitong.com</span>
          </p>
        </section>
      </div>
    </div>
  )
}
