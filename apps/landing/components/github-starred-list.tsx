'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ExternalLink, Star, Code, Filter, Search, Sparkles, Loader2, ChevronDown, ChevronUp, Info } from 'lucide-react'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'

// Define repository type
type Repository = {
  id: number
  name: string
  full_name: string
  owner: {
    login: string
    avatar_url: string
  }
  html_url: string
  description: string | null
  language: string | null
  stargazers_count: number
  topics: string[]
  created_at: string
  updated_at: string
  matchReason?: string // 添加匹配原因字段
}

// 分页响应类型
type PaginatedResponse = {
  data: Repository[]
  pagination: {
    page: number
    perPage: number
    totalPages: number | null
    hasMore: boolean
  }
}

// AI搜索配额类型
type SearchQuota = {
  searchCount: number
  dailyLimit: number
  remainingSearches: number
  canSearch: boolean
  resetTime: string
}

export default function GitHubStarredList() {
  const t = useTranslations('Manage')
  const currentLocale = useLocale() // 移至组件顶层
  const [repos, setRepos] = useState<Repository[]>([])
  const [filteredRepos, setFilteredRepos] = useState<Repository[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState('keyword')
  const [retryCount, setRetryCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const loaderRef = useRef<HTMLDivElement>(null)
  const MAX_RETRIES = 3
  const RETRY_DELAY = 1500 // 1.5秒
  const PER_PAGE = 20
  // 添加已加载页面的跟踪
  const [fetchedPages, setFetchedPages] = useState<Set<number>>(new Set())
  const isInitialMount = useRef(true)
  // 添加标志来确保只加载一次
  const hasStartedInitialFetch = useRef(false)
  const initialFetchComplete = useRef(false)

  // AI搜索相关状态
  const [aiQuery, setAiQuery] = useState('')
  const [isAiSearching, setIsAiSearching] = useState(false)
  const [aiSearchResult, setAiSearchResult] = useState<Repository[]>([])
  const [aiSearchError, setAiSearchError] = useState<string | null>(null)
  const [lastQuery, setLastQuery] = useState('')
  // 添加上次关键词搜索记录
  const [lastKeywordQuery, setLastKeywordQuery] = useState('')
  // 添加流式处理相关状态
  const [searchProgress, setSearchProgress] = useState(0)
  const [totalProgress, setTotalProgress] = useState(0)
  // 添加配额相关状态
  const [searchQuota, setSearchQuota] = useState<SearchQuota | null>(null)
  const [isLoadingQuota, setIsLoadingQuota] = useState(false)

  // 关键词搜索相关状态
  const [isKeywordSearching, setIsKeywordSearching] = useState(false)
  const [keywordSearchResult, setKeywordSearchResult] = useState<Repository[]>([])
  const [keywordSearchError, setKeywordSearchError] = useState<string | null>(null)
  const [keywordSearchProgress, setKeywordSearchProgress] = useState(0)
  const [keywordSearchTotal, setKeywordSearchTotal] = useState(0)
  // 添加分页搜索相关状态
  const [currentSearchPage, setCurrentSearchPage] = useState(1)
  const [totalSearchPages, setTotalSearchPages] = useState(0)
  const [searchPageSize, setSearchPageSize] = useState(50) // 每页搜索数量
  const [searchCompleted, setSearchCompleted] = useState(false) // 搜索是否完成
  const searchCancelRef = useRef(false) // 用于取消搜索
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null) // 存储搜索定时器

  // 添加用户ID和缓存相关状态
  const [userId, setUserId] = useState<string | null>(null)
  const userIdRef = useRef<string | null>(null) // 添加ref存储用户ID，避免竞态问题
  const [isCacheLoading, setIsCacheLoading] = useState(true)
  const [isUpdatingCache, setIsUpdatingCache] = useState(false)
  const [lastCacheUpdate, setLastCacheUpdate] = useState<string | null>(null)
  // 添加缓存块相关常量
  const CACHE_CHUNK_SIZE = 20 // 每个缓存块的大小，改为20个
  const CACHE_MAX_CHUNKS = 500 // 最大缓存块数，防止无限增长，增加上限以适应更小的块大小
  // 添加初始化标志，避免无限循环
  const userIdFetchedRef = useRef(false) // 标记是否已获取过用户ID

  // 获取星标仓库，支持分页
  const fetchStarredRepos = useCallback(
    async (page = 1, retry = 0) => {
      // 检查该页是否已经获取过，避免重复获取
      if (fetchedPages.has(page) && retry === 0) {
        console.log(`page ${page} has been fetched, skip`)

        // 如果有更多页并且不是强制刷新，考虑获取下一页
        if (hasMore && page >= currentPage) {
          setTimeout(() => {
            fetchStarredRepos(page + 1)
          }, 300)
        }
        return
      }

      // 对于第一页，确保只有一个请求正在进行
      if (page === 1 && hasStartedInitialFetch.current && retry === 0) {
        console.log('there is already a request for the first page, skip')
        return
      }

      // 标记第一页请求已经开始
      if (page === 1) {
        hasStartedInitialFetch.current = true
      }

      try {
        if (page === 1) {
          setInitialLoading(true)
        } else {
          setIsLoadingMore(true)
        }

        console.log(`attempt to get GitHub starred (page ${page}, attempt ${retry + 1}/${MAX_RETRIES + 1})`)
        const response = await fetch(`/api/github/starred?page=${page}&per_page=${PER_PAGE}`)

        if (response.status === 401 && retry < MAX_RETRIES) {
          // 401错误，可能是GitHub认证还未完成，进行重试
          console.log(`failed to get GitHub starred (401), retry in ${RETRY_DELAY / 1000} seconds (${retry + 1}/${MAX_RETRIES})`)
          setRetryCount(retry + 1)

          // 设置延迟重试
          setTimeout(() => {
            fetchStarredRepos(page, retry + 1)
          }, RETRY_DELAY)
          return
        }

        if (!response.ok) {
          throw new Error(`HTTP error ${response.status}`)
        }

        const result: PaginatedResponse = await response.json()
        console.log(`successfully fetched page ${page} data, total ${result.data.length} repositories`)

        // 标记该页已获取
        setFetchedPages(prev => {
          const newSet = new Set(prev)
          newSet.add(page)
          return newSet
        })

        if (page === 1) {
          setRepos(result.data)
          setFilteredRepos(result.data)
          // 标记初始化已完成
          initialFetchComplete.current = true
        } else {
          setRepos(prev => [...prev, ...result.data])
          setFilteredRepos(prev => [...prev, ...result.data])
        }

        setHasMore(result.pagination.hasMore)
        setCurrentPage(Math.max(currentPage, page))
        setRetryCount(0) // 成功后重置重试计数

        console.log('current user ID (ref):', userIdRef.current, '(state):', userId)
        if (userIdRef.current) {
          try {
            console.log(`save page ${page} data to cache, user ID:`, userIdRef.current)
            // 获取当前所有数据 - 不依赖状态变量，直接从localStorage读取现有缓存
            let allRepos = []

            // 首先尝试从缓存读取现有数据
            const cacheInfoKey = `github-stars-info-${userIdRef.current}`
            const cacheUpdateKey = `github-stars-updated-${userIdRef.current}`
            const updateTime = new Date().toISOString()

            // 如果不是第一页，尝试加载现有缓存
            if (page > 1) {
              try {
                const cachedInfoStr = localStorage.getItem(cacheInfoKey)

                if (cachedInfoStr) {
                  const cachedInfo = JSON.parse(cachedInfoStr)
                  const { totalChunks } = cachedInfo

                  // 从所有现有的缓存块中加载数据
                  for (let i = 0; i < totalChunks; i++) {
                    const chunkKey = `github-stars-chunk-${userIdRef.current}-${i}`
                    const chunkStr = localStorage.getItem(chunkKey)

                    if (chunkStr) {
                      const chunk = JSON.parse(chunkStr) as Repository[]
                      allRepos.push(...chunk)
                    }
                  }
                  console.log(`loaded ${allRepos.length} repositories from existing cache`)
                }
              } catch (err) {
                console.error('Error loading from cache:', err)
                // 出错时清空allRepos，确保至少保存当前页面数据
                allRepos = []
              }
            }

            // 防止重复，通过检查ID
            const existingIds = new Set(allRepos.map(repo => repo.id))
            const newRepos = result.data.filter(repo => !existingIds.has(repo.id))

            // 合并现有数据和新数据
            allRepos = [...allRepos, ...newRepos]
            console.log(`merge data: existing ${allRepos.length - newRepos.length} + new ${newRepos.length} = total ${allRepos.length}`)

            // 分块存储到localStorage
            const totalChunks = Math.ceil(allRepos.length / CACHE_CHUNK_SIZE)
            console.log(`save data to cache, total ${totalChunks} chunks, each ${CACHE_CHUNK_SIZE} repositories, total data ${allRepos.length}`)

            // 保存缓存元信息
            const cacheInfo = {
              totalRepos: allRepos.length,
              totalChunks: totalChunks,
              chunkSize: CACHE_CHUNK_SIZE,
              updateTime: updateTime,
            }
            localStorage.setItem(cacheInfoKey, JSON.stringify(cacheInfo))
            localStorage.setItem(cacheUpdateKey, updateTime)

            // 逐块保存数据
            for (let i = 0; i < totalChunks; i++) {
              const chunkStart = i * CACHE_CHUNK_SIZE
              const chunkEnd = Math.min(chunkStart + CACHE_CHUNK_SIZE, allRepos.length)
              const chunkData = allRepos.slice(chunkStart, chunkEnd)
              const chunkKey = `github-stars-chunk-${userIdRef.current}-${i}`
              localStorage.setItem(chunkKey, JSON.stringify(chunkData))
              console.log(`saved cache chunk ${i + 1}/${totalChunks}, contains ${chunkData.length} repositories`)
            }

            setLastCacheUpdate(updateTime)
            console.log(`successfully saved cache data, total ${allRepos.length} repositories, divided into ${totalChunks} chunks`)
          } catch (e) {
            console.error('failed to save cache data:', e)
          }
        } else {
          console.log('user ID is empty, skip cache saving')
        }

        // 自动加载下一页 - 替代瀑布流加载
        if (result.pagination.hasMore && !fetchedPages.has(page + 1)) {
          // 短暂延迟后加载下一页，给UI一个渲染当前页的机会
          setTimeout(() => {
            fetchStarredRepos(page + 1)
          }, 300)
        } else if (!result.pagination.hasMore) {
          // 所有页面已加载完成
          console.log('all GitHub starred data has been loaded')
        }
      } catch (err) {
        console.error('failed to get starred repositories:', err)
        if (retry < MAX_RETRIES) {
          // 使用函数参数retry而非状态retryCount
          // 其他错误也尝试重试
          console.log(`failed to get GitHub starred, retry in ${RETRY_DELAY / 1000} seconds (${retry + 1}/${MAX_RETRIES})`)
          setTimeout(() => {
            fetchStarredRepos(page, retry + 1)
          }, RETRY_DELAY)
        } else {
          // 所有重试都失败了
          setError('failed to get GitHub star list, please ensure you have authorized GitHub access and refresh the page to try again.')
          // 重置标志，允许后续重试
          if (page === 1) {
            hasStartedInitialFetch.current = false
            initialFetchComplete.current = false
          }
        }
      } finally {
        if (page === 1) {
          setInitialLoading(false)
        } else {
          setIsLoadingMore(false)
        }
      }
    },
    [MAX_RETRIES, RETRY_DELAY, PER_PAGE, fetchedPages, hasMore, currentPage, userId, repos]
  )

  // 检查本地缓存 - 修改逻辑，确保在有用户ID时才检查/加载缓存
  const checkLocalCache = useCallback((uid: string) => {
    if (!uid) {
      console.log('user ID is empty, cannot check cache')
      setIsCacheLoading(false)
      setInitialLoading(true)
      return
    }

    console.log('check local cache, user ID:', uid)
    try {
      setIsCacheLoading(true)
      // 构建基于用户ID的缓存键
      const cacheInfoKey = `github-stars-info-${uid}`
      const cacheUpdateKey = `github-stars-updated-${uid}`

      // 从localStorage获取缓存信息
      const cachedInfoStr = localStorage.getItem(cacheInfoKey)
      const cachedUpdateTime = localStorage.getItem(cacheUpdateKey)

      if (cachedInfoStr) {
        const cachedInfo = JSON.parse(cachedInfoStr)
        const { totalRepos, totalChunks, chunkSize, updateTime } = cachedInfo
        console.log(`found cache info: ${totalRepos} repositories, ${totalChunks} chunks`)

        // 如果有缓存信息，先只加载第一块数据用于快速显示
        const firstChunkKey = `github-stars-chunk-${uid}-0`
        const firstChunkStr = localStorage.getItem(firstChunkKey)

        if (firstChunkStr) {
          const firstChunk = JSON.parse(firstChunkStr) as Repository[]
          // 设置初始数据
          setRepos(firstChunk)
          setFilteredRepos(firstChunk)
          setLastCacheUpdate(cachedUpdateTime)

          console.log(`already loaded first chunk data, ${firstChunk.length} repositories, total ${totalRepos} repositories`)

          // 标记为准备好展示，但在背景中继续加载其余数据
          setIsCacheLoading(false)
          setInitialLoading(false)

          // 在背景中加载剩余数据
          setTimeout(() => {
            // 异步加载所有块
            const loadAllChunks = async () => {
              const allRepos: Repository[] = [...firstChunk]

              // 从第二块开始加载
              for (let i = 1; i < totalChunks; i++) {
                const chunkKey = `github-stars-chunk-${uid}-${i}`
                const chunkStr = localStorage.getItem(chunkKey)

                if (chunkStr) {
                  try {
                    const chunk = JSON.parse(chunkStr) as Repository[]
                    allRepos.push(...chunk)

                    // 每加载一块就更新仓库列表，让UI及时反映最新数据
                    setRepos([...allRepos])
                    setFilteredRepos([...allRepos])

                    console.log(`already loaded chunk ${i + 1}/${totalChunks} data, current total ${allRepos.length}/${totalRepos} repositories`)
                  } catch (e) {
                    console.error(`parse cache chunk ${i} error:`, e)
                  }
                } else {
                  console.warn(`cache chunk ${i} not found, may need to get data again`)
                }

                // 略微延迟以避免UI阻塞
                await new Promise(resolve => setTimeout(resolve, 10))
              }

              // 重置页面获取状态 - 假设缓存已包含所有数据
              setFetchedPages(new Set([1])) // 设置为已获取第一页，防止自动获取
              setHasMore(false) // 从缓存加载时，默认假设已经获取了所有数据
              // 标记初始化已完成
              initialFetchComplete.current = true
              hasStartedInitialFetch.current = true
              console.log('completed all cache data loading, total', allRepos.length, 'repositories')
            }

            loadAllChunks()
          }, 100)

          return // 早期返回，避免执行下面的代码
        } else {
          console.warn('found cache info but no first chunk data, need to get data again')
        }
      } else {
        console.log(`no cache info found for user ${uid}, need to get data from GitHub`)
      }

      // 如果没有缓存信息或第一块数据，从GitHub获取
      setIsCacheLoading(false)
      setInitialLoading(true)
      // 确保我们只调用一次fetchStarredRepos
      if (!hasStartedInitialFetch.current) {
        console.log('start getting data from GitHub')
        fetchStarredRepos(1)
      }
    } catch (err) {
      console.error('failed to check local cache:', err)
      setIsCacheLoading(false)
      setInitialLoading(true)
      // 如果出错，从GitHub获取数据
      // 确保我们只调用一次fetchStarredRepos
      if (!hasStartedInitialFetch.current) {
        console.log('cache check error, get data from GitHub')
        fetchStarredRepos(1)
      }
    }
  }, []) // 移除fetchStarredRepos依赖，避免循环

  // 获取用户ID - 修改为只执行一次
  useEffect(() => {
    // 如果已经获取过用户ID，不再重复执行
    if (userIdFetchedRef.current) {
      console.log('already got user ID, skip')
      return
    }

    const fetchUserId = async () => {
      try {
        // 标记已尝试获取用户ID，无论成功与否
        userIdFetchedRef.current = true

        // 使用正确的导入路径
        const { createClient } = await import('@/utils/supabase/client')
        const supabase = createClient()
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (session?.user) {
          const uid = session.user.id
          console.log('got user ID:', uid)
          setUserId(uid)
          userIdRef.current = uid // 同时更新ref值
          // 获取用户ID后，检查本地缓存
          checkLocalCache(uid)
        } else {
          // 未登录状态，无法获取缓存
          console.log('no user ID got, cannot use cache')
          setIsCacheLoading(false)
          setInitialLoading(true)
          // 即使没有用户ID，也允许获取数据但不缓存
          userIdRef.current = null
          if (!hasStartedInitialFetch.current) {
            console.log('no user ID, get data but not cache')
            fetchStarredRepos(1)
          }
        }
      } catch (err) {
        console.error('failed to get user ID:', err)
        setIsCacheLoading(false)
        setInitialLoading(true)
        // 如果获取用户ID出错，也允许获取数据但不缓存
        userIdRef.current = null
        if (!hasStartedInitialFetch.current) {
          console.log('get user ID error, get data but not cache')
          fetchStarredRepos(1)
        }
      }
    }

    console.log('start getting user ID')
    fetchUserId()
  }, []) // 空依赖，确保只执行一次

  // 原加载更多结果函数 - 保留但不再使用Intersection Observer自动触发
  const loadMoreRepos = useCallback(() => {
    if (!isLoadingMore && hasMore) {
      fetchStarredRepos(currentPage + 1)
    }
  }, [fetchStarredRepos, currentPage, isLoadingMore, hasMore])

  // 更新本地缓存，使用分块存储
  const updateLocalCache = useCallback(async () => {
    const uid = userIdRef.current // 使用ref中存储的用户ID
    if (!uid) {
      console.log('user ID is empty, cannot update cache')
      return
    }

    try {
      setIsUpdatingCache(true)
      // 重置已获取页面的状态，确保重新获取所有页面
      setFetchedPages(new Set())
      // 从GitHub重新获取所有数据，改为顺序加载方式
      const allRepos: Repository[] = []

      // 定义一个内部递归函数来顺序加载页面
      const fetchPageSequentially = async (page: number) => {
        // 使用现有的fetchStarredRepos函数的逻辑，但显示不同的进度
        const response = await fetch(`/api/github/starred?page=${page}&per_page=${PER_PAGE}`)

        if (!response.ok) {
          throw new Error(`HTTP error ${response.status}`)
        }

        const result: PaginatedResponse = await response.json()
        allRepos.push(...result.data)

        // 更新已获取页面集合
        setFetchedPages(prev => {
          const newSet = new Set(prev)
          newSet.add(page)
          return newSet
        })

        // 更新进度状态，让用户知道正在获取数据
        setSearchProgress(allRepos.length)
        setTotalProgress(result.pagination.hasMore ? allRepos.length + PER_PAGE : allRepos.length)

        // 是否有更多页面
        if (result.pagination.hasMore) {
          // 给UI一个更新的机会，然后加载下一页
          await new Promise(resolve => setTimeout(resolve, 300))
          await fetchPageSequentially(page + 1)
        } else {
          // 所有页面都加载完成，更新本地缓存
          const cacheInfoKey = `github-stars-info-${uid}`
          const cacheUpdateKey = `github-stars-updated-${uid}`
          const updateTime = new Date().toISOString()

          // 分块存储数据
          const totalChunks = Math.ceil(allRepos.length / CACHE_CHUNK_SIZE)
          console.log(`save data to cache, total ${totalChunks} chunks, each ${CACHE_CHUNK_SIZE} repositories`)

          // 保存缓存元信息
          const cacheInfo = {
            totalRepos: allRepos.length,
            totalChunks: totalChunks,
            chunkSize: CACHE_CHUNK_SIZE,
            updateTime: updateTime,
          }
          localStorage.setItem(cacheInfoKey, JSON.stringify(cacheInfo))
          localStorage.setItem(cacheUpdateKey, updateTime)

          // 逐块保存数据
          for (let i = 0; i < totalChunks; i++) {
            const chunkStart = i * CACHE_CHUNK_SIZE
            const chunkEnd = Math.min(chunkStart + CACHE_CHUNK_SIZE, allRepos.length)
            const chunkData = allRepos.slice(chunkStart, chunkEnd)
            const chunkKey = `github-stars-chunk-${uid}-${i}`
            localStorage.setItem(chunkKey, JSON.stringify(chunkData))
          }

          // 更新状态
          setRepos(allRepos)
          setFilteredRepos(allRepos)
          setLastCacheUpdate(updateTime)
          console.log('updated local cache, total', allRepos.length, 'repositories')
        }
      }

      // 从第一页开始顺序加载
      await fetchPageSequentially(1)
    } catch (err) {
      console.error('failed to update local cache:', err)
      setError('failed to update local cache, please try again later.')
    } finally {
      setIsUpdatingCache(false)
      setSearchProgress(0)
      setTotalProgress(0)
    }
  }, [PER_PAGE, repos])

  // 处理输入变化，立即设置搜索状态
  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchTerm(value)

    // 只在输入为空时重置状态，其他时候不做任何UI交互
    if (value.trim().length === 0) {
      // 清空输入时，立即重置搜索状态
      setIsKeywordSearching(false)
      setKeywordSearchResult([])
      setAiSearchResult([]) // 同时清除AI搜索结果
      setKeywordSearchError(null) // 重置关键词搜索错误状态
      setAiSearchError(null) // 重置AI搜索错误状态
      setSearchCompleted(false) // 重置搜索完成状态
      console.log('clear search')
    }

    // 在关键词搜索标签下，如果搜索词变化了（与上次搜索不同），清除之前的结果，但不更新UI状态
    if (activeTab === 'keyword' && lastKeywordQuery && value.trim() !== lastKeywordQuery) {
      setKeywordSearchResult([]) // 清空之前的关键词搜索结果，但不设置搜索中状态
      setKeywordSearchError(null) // 重置关键词搜索错误状态
      setSearchCompleted(false) // 重置搜索完成状态
    }

    // 在AI搜索标签下，如果搜索词变化了（与上次搜索不同），清除之前的结果
    if (activeTab === 'ai' && lastQuery && value.trim() !== lastQuery) {
      setAiSearchResult([]) // 清空之前的AI搜索结果
      setAiSearchError(null) // 重置AI搜索错误状态
      setSearchCompleted(false) // 重置搜索完成状态
    }
  }

  // 使用useEffect监听searchTerm变化，执行关键词搜索
  useEffect(() => {
    if (activeTab === 'keyword') {
      if (searchTerm.trim().length === 0) {
        // 无搜索词，重置到普通模式，显示所有仓库
        setKeywordSearchResult([])
        setIsKeywordSearching(false)
        setFilteredRepos(repos)

        // 当清空搜索框时，检查是否需要重新加载
        if (repos.length === 0 && !initialLoading) {
          setCurrentPage(1)
          fetchStarredRepos(1)
        }
      }
      // 有搜索词时不做任何操作，等待用户点击搜索按钮
    }
  }, [searchTerm, activeTab, repos, initialLoading])

  // 添加监听activeTab变化的effect
  useEffect(() => {
    // 当切换到keyword标签时，如果无搜索词但repos为空，则加载第一页
    if (activeTab === 'keyword' && searchTerm.trim().length === 0 && repos.length === 0 && !initialLoading) {
      setCurrentPage(1)
      fetchStarredRepos(1)
    }
  }, [activeTab, repos.length, initialLoading, searchTerm])

  // 监听搜索状态变化，当搜索词被清空时重置界面状态
  useEffect(() => {
    // 监测到搜索词从有到无的变化
    if (activeTab === 'keyword' && searchTerm.trim() === '') {
      // 如果没有搜索结果或者初次加载中，则不需要操作
      if (repos.length === 0 && !initialLoading) {
        console.log('Search cleared, reloading first page')
        setCurrentPage(1)
        fetchStarredRepos(1)
      }
    }
  }, [searchTerm, activeTab, repos.length, initialLoading])

  // 关键词搜索函数 - 渐进式搜索缓存块
  const handleKeywordSearch = async () => {
    if (!searchTerm.trim()) return

    try {
      // 重置搜索状态，但保留进度显示
      setKeywordSearchError(null)
      setKeywordSearchResult([]) // 清空之前的结果
      setLastKeywordQuery(searchTerm) // 记录当前搜索词
      setSearchCompleted(false)
      searchCancelRef.current = false
      // 设置初始搜索状态，确保进度条可见
      setIsKeywordSearching(true) // 点击搜索按钮后设置为搜索中状态
      setKeywordSearchProgress(1) // 设为1而非0，显示有进度

      // 从本地缓存搜索 - 使用分块方式
      if (userId) {
        const cacheInfoKey = `github-stars-info-${userId}`
        const cachedInfoStr = localStorage.getItem(cacheInfoKey)

        if (cachedInfoStr) {
          // 解析缓存信息
          const cachedInfo = JSON.parse(cachedInfoStr)
          const { totalRepos, totalChunks, chunkSize } = cachedInfo

          // 设置搜索进度信息
          setKeywordSearchTotal(totalRepos)
          setTotalSearchPages(totalChunks)
          setCurrentSearchPage(1)
          console.log(`chunked search cache, total ${totalChunks} chunks, each about ${chunkSize} repositories`)

          // 执行分块搜索
          const searchTerm_lower = searchTerm.toLowerCase()
          const results: Repository[] = []
          let processedItems = 0

          // 定义块搜索函数
          const searchChunk = async (chunkIndex: number) => {
            if (searchCancelRef.current) return

            // 更新当前搜索块
            setCurrentSearchPage(chunkIndex + 1)

            // 尝试获取缓存块
            const chunkKey = `github-stars-chunk-${userId}-${chunkIndex}`
            const chunkStr = localStorage.getItem(chunkKey)

            if (chunkStr) {
              try {
                // 解析块数据
                const chunk = JSON.parse(chunkStr) as Repository[]

                // 更新进度
                setKeywordSearchProgress(processedItems)
                console.log(`search chunk ${chunkIndex + 1}/${totalChunks} (${processedItems}/${totalRepos})`)

                // 搜索当前块
                const chunkResults = chunk.filter(repo => {
                  const name = repo.name.toLowerCase()
                  const fullName = repo.full_name.toLowerCase()
                  const description = repo.description ? repo.description.toLowerCase() : ''
                  const topics = repo.topics ? repo.topics.join(' ').toLowerCase() : ''

                  return (
                    name.includes(searchTerm_lower) ||
                    fullName.includes(searchTerm_lower) ||
                    description.includes(searchTerm_lower) ||
                    topics.includes(searchTerm_lower)
                  )
                })

                // 添加当前块的结果
                if (chunkResults.length > 0) {
                  results.push(...chunkResults)
                  setKeywordSearchResult([...results]) // 立即更新UI显示搜索结果
                }

                // 更新处理项目数
                processedItems += chunk.length
                setKeywordSearchProgress(processedItems)
              } catch (e) {
                console.error(`parse cache chunk ${chunkIndex} error:`, e)
              }
            }

            // 检查是否有下一块
            if (chunkIndex + 1 < totalChunks && !searchCancelRef.current) {
              // 短暂延迟后处理下一块，让UI有时间更新
              searchTimeoutRef.current = setTimeout(() => {
                searchChunk(chunkIndex + 1)
              }, 10)
            } else {
              // 所有块处理完成
              console.log(`search completed, found ${results.length} results`)
              setKeywordSearchResult(results)
              setIsKeywordSearching(false)
              setSearchCompleted(true)

              // 如果没有结果，提供反馈
              if (results.length === 0) {
                setKeywordSearchError(t('search.noResultsFound'))
              }
            }
          }

          // 开始从第一块搜索
          await searchChunk(0)
          return
        }
      }

      // 如果没有分块缓存，使用API或整块缓存搜索
      console.log('no chunk cache, try legacy cache or API search')

      // 尝试使用常规缓存
      const legacyCacheKey = `github-stars-${userId}`
      const legacyCache = localStorage.getItem(legacyCacheKey)

      if (legacyCache) {
        // 如果有旧格式的缓存数据，使用旧方式搜索
        console.log('use legacy cache search')
        const allRepos = JSON.parse(legacyCache) as Repository[]

        // 设置搜索参数
        const total = allRepos.length
        const pageCount = Math.ceil(total / searchPageSize)
        setKeywordSearchTotal(total)
        setTotalSearchPages(pageCount)
        setCurrentSearchPage(1)

        // 分批搜索
        const searchTerm_lower = searchTerm.toLowerCase()
        const results: Repository[] = []

        for (let i = 0; i < total; i += searchPageSize) {
          if (searchCancelRef.current) break

          // 更新进度
          setKeywordSearchProgress(i)
          const endIdx = Math.min(i + searchPageSize, total)
          console.log(`search progress: ${i}/${total}`)

          // 处理当前批次
          const batch = allRepos.slice(i, endIdx)
          const batchResults = batch.filter(repo => {
            const name = repo.name.toLowerCase()
            const fullName = repo.full_name.toLowerCase()
            const description = repo.description ? repo.description.toLowerCase() : ''
            const topics = repo.topics ? repo.topics.join(' ').toLowerCase() : ''

            return (
              name.includes(searchTerm_lower) ||
              fullName.includes(searchTerm_lower) ||
              description.includes(searchTerm_lower) ||
              topics.includes(searchTerm_lower)
            )
          })

          // 添加结果并更新UI
          if (batchResults.length > 0) {
            results.push(...batchResults)
            setKeywordSearchResult([...results])
          }

          // 在UI线程能够更新的情况下非阻塞
          await new Promise(resolve => setTimeout(resolve, 10))
        }

        // 完成搜索
        setKeywordSearchProgress(total)
        console.log(`search completed, found ${results.length} results`)
        setKeywordSearchResult(results)
        setIsKeywordSearching(false)
        setSearchCompleted(true)

        // 如果没有结果，提供反馈
        if (results.length === 0) {
          setKeywordSearchError(t('search.noResultsFound'))
        }

        return
      }

      // 如果也没有常规缓存，使用API搜索
      console.log('no local cache, use API search')

      // 创建流式请求
      const response = await fetch('/api/github/keyword-search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: searchTerm }),
      })

      if (!response.ok) {
        throw new Error(`search request failed: ${response.status}`)
      }

      if (!response.body) {
        throw new Error('response has no readable stream')
      }

      // 读取流数据
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        // 解码接收到的数据
        buffer += decoder.decode(value, { stream: true })

        // 处理接收到的所有完整行
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // 保留最后一个不完整的行

        for (const line of lines) {
          if (!line.trim()) continue

          try {
            const data = JSON.parse(line)

            switch (data.type) {
              case 'start':
                console.log(`start keyword search, total ${data.total} repositories`)
                setTotalSearchPages(Math.ceil(data.total / searchPageSize))
                break

              case 'progress':
                setKeywordSearchProgress(data.current)
                setKeywordSearchTotal(data.total)
                setCurrentSearchPage(Math.floor(data.current / searchPageSize) + 1)
                break

              case 'batch':
                // 将这批结果添加到现有结果中
                setKeywordSearchResult(prev => {
                  // 创建一个新的Set来存储已有ID，避免重复
                  const existingIds = new Set(prev.map(repo => repo.id))
                  // 过滤掉已有的仓库，只添加新的
                  const newRepos = data.results.filter(repo => !existingIds.has(repo.id))
                  return [...prev, ...newRepos]
                })
                break

              case 'final':
                // 最终结果可能包含之前没见过的仓库
                setKeywordSearchResult(data.results)
                setIsKeywordSearching(false)
                setSearchCompleted(true)
                break

              case 'error':
                setKeywordSearchError(data.message || t('searchProcessingFailed'))
                setIsKeywordSearching(false)
                break
            }
          } catch (e) {
            console.error('failed to parse server message:', e, line)
          }
        }
      }

      // 如果没有结果，提供反馈
      setIsKeywordSearching(false)
      setSearchCompleted(true)
      if (keywordSearchResult.length === 0) {
        setKeywordSearchError(t('search.noResultsFound'))
      }
    } catch (err) {
      console.error('keyword search error:', err)
      setKeywordSearchError(t('searchFailed'))
      setIsKeywordSearching(false)
      setSearchCompleted(true)
    }
  }

  // 取消搜索
  const cancelSearch = () => {
    searchCancelRef.current = true
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    setIsKeywordSearching(false)
    setSearchCompleted(true)
    console.log('search cancelled')
  }

  // 清除搜索并重置到列表状态
  const clearSearch = () => {
    // 取消任何正在进行的搜索
    cancelSearch()

    setSearchTerm('')
    setKeywordSearchResult([])
    setKeywordSearchError(null)
    setSearchCompleted(false)
    setCurrentSearchPage(1)

    // 短暂延迟后检查数据状态
    setTimeout(() => {
      // 重新显示加载器，确保Intersection Observer能够监测到
      if (loaderRef.current) {
        loaderRef.current.style.display = 'block'
      }

      // 如果repos为空，重新加载第一页
      if (repos.length === 0) {
        setCurrentPage(1)
        fetchStarredRepos(1)
      }
    }, 100)
  }

  // 获取用户的AI搜索配额
  const fetchSearchQuota = useCallback(async () => {
    try {
      setIsLoadingQuota(true)
      const response = await fetch('/api/search/quota')

      if (!response.ok) {
        const errorData = await response.json()
        console.error('failed to get search quota:', errorData)
        return null
      }

      const quotaData = await response.json()
      setSearchQuota(quotaData)
      return quotaData
    } catch (error) {
      console.error('failed to get search quota:', error)
      return null
    } finally {
      setIsLoadingQuota(false)
    }
  }, [])

  // 初始加载获取搜索配额
  useEffect(() => {
    fetchSearchQuota()
  }, [])

  // 修改获取当前应该显示的仓库列表
  const getCurrentRepos = () => {
    // 如果有搜索词，返回对应的搜索结果
    if (searchTerm.trim().length > 0) {
      // 对于关键词搜索，不再使用缓存，只有显示当前搜索状态的结果
      if (activeTab === 'keyword') {
        // 如果当前正在搜索中或已经点击过搜索按钮，显示搜索结果
        if (isKeywordSearching || (searchCompleted && lastKeywordQuery === searchTerm)) {
          return keywordSearchResult
        } else {
          // 搜索词输入过程中，继续显示所有仓库
          return filteredRepos
        }
      }
      // 对于AI搜索，也不使用缓存，只有正在搜索或已完成搜索时才显示结果
      else if (isAiSearching || (searchCompleted && lastQuery === searchTerm)) {
        return aiSearchResult
      } else {
        // 搜索词输入过程中，显示初始仓库列表
        return filteredRepos
      }
    }
    // 无搜索词时显示所有仓库
    return filteredRepos
  }

  // 检查是否应该显示无限滚动加载器 - 改为显示加载更多按钮
  const shouldShowInfiniteLoader = () => {
    // 只在关键词标签下且没有搜索词时显示加载状态
    return activeTab === 'keyword' && searchTerm.trim().length === 0 && hasMore
  }

  const currentRepos = getCurrentRepos()

  // 初始加载第一页数据 - 移除此效果，改为在获取用户ID后加载
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      // 移除这里的直接加载，改为在获取用户ID后加载
      // fetchStarredRepos(1);
      console.log('component initialized, waiting for user ID to load data')
    }
  }, [])

  // 修改AI搜索函数以使用本地缓存数据
  const handleAiSearch = async () => {
    if (!searchTerm.trim()) return

    try {
      // 首先检查配额
      const quota = await fetchSearchQuota()
      if (!quota || !quota.canSearch) {
        setAiSearchError(`${t('search.quotaError', { limit: quota?.dailyLimit || 5 })}`)
        return
      }

      setIsAiSearching(true)
      setAiSearchError(null)
      setLastQuery(searchTerm)
      setAiSearchResult([]) // 清空之前的结果
      setSearchProgress(0)
      setTotalProgress(0)

      // 确保有用户ID和缓存数据
      if (!userIdRef.current) {
        setAiSearchError('cannot get user ID, please re-login')
        setIsAiSearching(false)
        return
      }

      // 从缓存中搜索
      const cacheInfoKey = `github-stars-info-${userIdRef.current}`
      const cachedInfoStr = localStorage.getItem(cacheInfoKey)

      if (!cachedInfoStr) {
        setAiSearchError('no cache data found, please update data first')
        setIsAiSearching(false)
        return
      }

      // 解析缓存信息
      const cachedInfo = JSON.parse(cachedInfoStr)
      const { totalRepos, totalChunks } = cachedInfo

      // 设置进度初始值
      setTotalProgress(totalRepos)
      console.log(`AI search local cache, total ${totalChunks} chunks, total ${totalRepos} repositories`)

      // 准备请求参数
      const batchSize = 10 // 每批发送给AI的仓库数量
      const query = searchTerm
      let processedRepos = 0
      let results: Repository[] = []

      // 分批加载缓存块并发送给AI分析
      for (let i = 0; i < totalChunks; i++) {
        const chunkKey = `github-stars-chunk-${userIdRef.current}-${i}`
        const chunkStr = localStorage.getItem(chunkKey)

        if (!chunkStr) {
          console.warn(`AI search: cache chunk ${i} not found, skip`)
          continue
        }

        try {
          // 解析当前块
          const chunk = JSON.parse(chunkStr) as Repository[]

          // 更新处理进度
          processedRepos += chunk.length
          setSearchProgress(processedRepos)

          // 分批处理当前块
          for (let j = 0; j < chunk.length; j += batchSize) {
            const batch = chunk.slice(j, j + batchSize)

            // 计算真实的批次索引和总批次数
            const totalBatches = Math.ceil(totalRepos / batchSize)
            const overallBatchIndex = Math.floor((i * CACHE_CHUNK_SIZE + j) / batchSize)

            // 发送批次到AI进行分析
            const response = await fetch('/api/github/ai-search-batch', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                query: query,
                repos: batch,
                batchIndex: overallBatchIndex,
                totalBatches: totalBatches,
                locale: currentLocale, // 使用组件顶层获取的 currentLocale
              }),
            })

            if (!response.ok) {
              throw new Error(`AI search request failed: ${response.status}`)
            }

            const batchResults = await response.json()

            if (batchResults.matches && Array.isArray(batchResults.matches)) {
              // 添加匹配的结果
              const newMatches = batchResults.matches.filter(repo => !results.some(r => r.id === repo.id))

              if (newMatches.length > 0) {
                results = [...results, ...newMatches]
                setAiSearchResult(results)
                console.log(`AI search: batch ${i + 1}/${totalChunks} found ${newMatches.length} matching results, current total ${results.length} results`)
              }
            }

            // 给UI更新的时间
            await new Promise(resolve => setTimeout(resolve, 50))
          }
        } catch (e) {
          console.error(`AI search process cache chunk ${i} error:`, e)
        }
      }

      // 搜索完成
      setIsAiSearching(false)
      setSearchCompleted(true)

      // 更新配额
      await fetchSearchQuota()

      // 如果没有结果
      if (results.length === 0) {
        setAiSearchError(t('search.noResultsFound'))
      }
    } catch (err) {
      console.error('AI search error:', err)
      setAiSearchError(t('searchFailed'))
      setIsAiSearching(false)
    }
  }

  return (
    <div className='container mx-auto py-6'>
      <div className='mb-6'>
        <div className='flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 gap-3'>
          <h2 className='text-2xl font-bold'>{t('githubStars')}</h2>
          <div className='flex flex-wrap items-center gap-2'>
            {lastCacheUpdate && (
              <span className='text-xs text-muted-foreground'>
                {t('search.lastUpdated')} {new Date(lastCacheUpdate).toLocaleString()}
              </span>
            )}
            <Button variant='outline' size='sm' onClick={updateLocalCache} disabled={isUpdatingCache || !userIdRef.current} className='flex items-center gap-1'>
              {isUpdatingCache ? (
                <>
                  <Loader2 className='h-3 w-3 animate-spin' />
                  {t('search.updating')}
                </>
              ) : (
                <>
                  <svg
                    xmlns='http://www.w3.org/2000/svg'
                    width='16'
                    height='16'
                    viewBox='0 0 24 24'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='2'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    className='mr-1'
                  >
                    <path d='M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' />
                    <path d='M3 3v5h5' />
                    <path d='M3 16a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 20' />
                    <path d='M16 8H3' />
                    <path d='M8 16H3v5' />
                  </svg>
                  {t('search.updateData')}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* 搜索框与搜索类型选择 */}
        <div className='space-y-4'>
          <div className='flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2'>
            <div className='relative w-full'>
              <Search className='absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                type='text'
                placeholder={activeTab === 'keyword' ? t('search.placeholder') : t('search.aiPlaceholder')}
                className='pl-8 pr-20'
                value={searchTerm}
                onChange={handleSearchInputChange}
              />
              {searchTerm.trim().length > 0 && (
                <Button variant='ghost' className='absolute right-0 top-0 h-full px-3' onClick={clearSearch}>
                  {t('search.clear')}
                </Button>
              )}
            </div>
            <div className='flex justify-between items-center'>
              <div className='flex bg-muted p-1 rounded-md'>
                <Button variant={activeTab === 'keyword' ? 'default' : 'ghost'} size='sm' onClick={() => setActiveTab('keyword')} className='rounded-sm'>
                  {t('search.keyword')}
                </Button>
                <Button
                  variant={activeTab === 'ai' ? 'default' : 'ghost'}
                  size='sm'
                  onClick={() => setActiveTab('ai')}
                  className='rounded-sm flex items-center gap-1'
                >
                  <Sparkles className='h-3 w-3' />
                  {t('search.ai')}
                </Button>
              </div>
              <Button
                onClick={activeTab === 'keyword' ? handleKeywordSearch : handleAiSearch}
                disabled={
                  (activeTab === 'keyword' && !searchTerm.trim()) ||
                  (activeTab === 'ai' && (!searchTerm.trim() || (searchQuota && !searchQuota.canSearch))) ||
                  isKeywordSearching ||
                  isAiSearching
                }
                size='sm'
                className='ml-2'
              >
                {isKeywordSearching || isAiSearching ? <Loader2 className='h-4 w-4 animate-spin mr-1' /> : <Search className='h-4 w-4 mr-1' />}
                {t('search.search')}
              </Button>
            </div>
          </div>

          {/* Display quota information - AI search mode only */}
          {activeTab === 'ai' && searchQuota && (
            <div className={`text-xs ${searchQuota.canSearch ? 'text-muted-foreground' : 'text-amber-600 font-medium'}`}>
              {t('search.quotaInfo', {
                current: searchQuota.searchCount,
                limit: searchQuota.dailyLimit,
              })}
              {!searchQuota.canSearch && ` - ${t('search.limitReached')}`}
            </div>
          )}
          {activeTab === 'ai' && isLoadingQuota && <div className='text-xs text-muted-foreground'>{t('search.loadingQuota')}</div>}
        </div>
      </div>

      {/* Search results display section */}
      {error ? (
        <div className='flex flex-col items-center justify-center p-6 text-center'>
          <div className='text-red-500 mb-4'>
            <svg className='w-12 h-12 mx-auto' fill='none' stroke='currentColor' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'>
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'
              ></path>
            </svg>
          </div>
          <h2 className='text-xl font-bold mb-2'>{t('search.error.title')}</h2>
          <p className='text-gray-600 mb-4'>{error}</p>
          <Button onClick={() => window.location.reload()}>{t('search.error.retry')}</Button>
        </div>
      ) : (
        <div>
          {/* 修改显示逻辑，统一搜索进度显示 */}
          {isUpdatingCache ? (
            // 更新缓存中的显示
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <Loader2 className='h-8 w-8 animate-spin text-primary mb-4' />
              <h3 className='text-lg font-medium'>{t('search.cache.updating')}</h3>
              <p className='text-gray-500 mt-2'>{t('search.cache.fetchingData')}</p>

              {/* 更新进度条 */}
              {totalProgress > 0 && (
                <div className='w-full max-w-md mt-6'>
                  <div className='relative pt-1'>
                    <div className='flex mb-2 items-center justify-between'>
                      <div>
                        <span className='text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-primary-foreground bg-primary'>
                          {Math.round((searchProgress / totalProgress) * 100)}%
                        </span>
                      </div>
                      <div className='text-right'>
                        <span className='text-xs font-semibold inline-block text-primary'>{t('search.cache.progress', { count: searchProgress })}</span>
                      </div>
                    </div>
                    <div className='overflow-hidden h-2 mb-4 text-xs flex rounded bg-muted'>
                      <div
                        style={{ width: `${(searchProgress / totalProgress) * 100}%` }}
                        className='shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-primary'
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : isCacheLoading ? (
            // 本地缓存加载中
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <Loader2 className='h-8 w-8 animate-spin text-primary mb-4' />
              <h3 className='text-lg font-medium'>{t('search.cache.checking')}</h3>
              <p className='text-gray-500 mt-2'>{t('search.cache.loadingData')}</p>
            </div>
          ) : isKeywordSearching || isAiSearching ? (
            // 搜索中状态 - 统一关键词和AI搜索的进度显示
            <div className='flex flex-col items-center justify-center py-12 text-center'>
              <Loader2 className='h-8 w-8 animate-spin text-primary mb-4' />
              <h3 className='text-lg font-medium'>{activeTab === 'keyword' ? t('search.searching') : t('search.aiSearching')}</h3>
              <p className='text-gray-500 mt-2'>{searchTerm && `${t('search.searchQuery')} "${searchTerm}"`}</p>

              {/* 搜索进度显示 - 总是显示进度条 */}
              <div className='w-full max-w-md mt-6'>
                <div className='relative pt-1'>
                  <div className='flex mb-2 items-center justify-between'>
                    <div>
                      <span className='text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-primary-foreground bg-primary'>
                        {activeTab === 'keyword'
                          ? keywordSearchTotal > 0
                            ? Math.round((keywordSearchProgress / keywordSearchTotal) * 100)
                            : 0
                          : totalProgress > 0
                            ? Math.round((searchProgress / totalProgress) * 100)
                            : 0}
                        %
                      </span>
                    </div>
                    <div className='text-right'>
                      <span className='text-xs font-semibold inline-block text-primary'>
                        {activeTab === 'keyword'
                          ? keywordSearchTotal > 0
                            ? `${t('search.searchQuery')} ${currentSearchPage}/${totalSearchPages} (${keywordSearchProgress}/${keywordSearchTotal})`
                            : t('search.pleaseWait')
                          : totalProgress > 0
                            ? `${t('search.aiAnalyzing')} ${searchProgress}/${totalProgress}`
                            : t('search.aiAnalyzing')}
                      </span>
                    </div>
                  </div>
                  <div className='overflow-hidden h-2 mb-4 text-xs flex rounded bg-muted'>
                    <div
                      style={{
                        width:
                          activeTab === 'keyword'
                            ? keywordSearchTotal > 0
                              ? `${(keywordSearchProgress / keywordSearchTotal) * 100}%`
                              : '5%'
                            : totalProgress > 0
                              ? `${(searchProgress / totalProgress) * 100}%`
                              : '5%',
                      }}
                      className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center ${
                        (activeTab === 'keyword' && keywordSearchTotal > 0) || (activeTab === 'ai' && totalProgress > 0)
                          ? 'bg-primary'
                          : 'bg-primary/50 animate-pulse'
                      }`}
                    />
                  </div>
                </div>

                {/* 添加取消按钮 */}
                <Button variant='outline' size='sm' onClick={cancelSearch} className='mt-2'>
                  {t('search.clear')}
                </Button>

                {/* 如果已有部分结果，显示 */}
                {((activeTab === 'keyword' && keywordSearchResult.length > 0) || (activeTab === 'ai' && aiSearchResult.length > 0)) && (
                  <div className='mt-4 text-sm'>
                    {t('search.found')} <span className='font-medium'>{activeTab === 'keyword' ? keywordSearchResult.length : aiSearchResult.length}</span>{' '}
                    {t('search.results')} ({t('search.searching')})
                  </div>
                )}
              </div>
            </div>
          ) : initialLoading ? (
            // 初始加载状态 - 骨架屏
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
              {[...Array(6)].map((_, i) => (
                <Card key={i} className='overflow-hidden'>
                  <CardHeader className='pb-2'>
                    <Skeleton className='h-5 w-2/3' />
                  </CardHeader>
                  <CardContent className='space-y-2'>
                    <Skeleton className='h-4 w-full' />
                    <Skeleton className='h-4 w-5/6' />
                    <div className='flex flex-wrap gap-1 mt-2'>
                      <Skeleton className='h-6 w-16 rounded-full' />
                      <Skeleton className='h-6 w-20 rounded-full' />
                      <Skeleton className='h-6 w-12 rounded-full' />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : getCurrentRepos().length > 0 ||
            (activeTab === 'keyword' && searchTerm.trim().length > 0 && !lastKeywordQuery) ||
            (activeTab === 'ai' && searchTerm.trim().length > 0 && !isAiSearching) ? (
            // 有结果状态，或未执行搜索的输入状态
            <>
              {/* 搜索结果数量显示 */}
              {searchTerm.trim().length > 0 && searchCompleted && (activeTab === 'keyword' ? lastKeywordQuery === searchTerm : lastQuery === searchTerm) && (
                <div className='mb-4 text-sm text-muted-foreground'>
                  {t('search.found')} <span className='font-medium'>{activeTab === 'keyword' ? keywordSearchResult.length : aiSearchResult.length}</span>{' '}
                  {t('search.resultsForQuery')} <span className='font-medium'>"{activeTab === 'keyword' ? lastKeywordQuery : lastQuery}"</span>
                </div>
              )}

              <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                {getCurrentRepos().map(repo => (
                  <Card key={repo.id} className='overflow-hidden h-full flex flex-col'>
                    <CardHeader className='pb-2'>
                      <div className='flex justify-between items-start'>
                        <CardTitle className='text-lg truncate'>{repo.name}</CardTitle>
                        <a href={repo.html_url} target='_blank' rel='noopener noreferrer' className='text-gray-500 hover:text-gray-700 transition-colors'>
                          <ExternalLink size={18} />
                        </a>
                      </div>
                      <CardDescription className='text-sm truncate'>{repo.owner.login}</CardDescription>
                    </CardHeader>
                    <CardContent className='flex-grow'>
                      <p className='text-sm text-gray-600 line-clamp-3 mb-4'>{repo.description || t('search.noDescription')}</p>
                      <div className='flex flex-wrap gap-2'>
                        {repo.language && (
                          <Badge variant='outline' className='flex items-center gap-1'>
                            <Code size={14} />
                            {repo.language}
                          </Badge>
                        )}
                        <Badge variant='outline' className='flex items-center gap-1'>
                          <Star size={14} />
                          {repo.stargazers_count}
                        </Badge>
                      </div>
                      <div className='flex flex-wrap gap-1 mt-3'>
                        {repo.topics.slice(0, 3).map(topic => (
                          <Badge key={topic} variant='secondary' className='text-xs'>
                            {topic}
                          </Badge>
                        ))}
                        {repo.topics.length > 3 && (
                          <Badge variant='secondary' className='text-xs'>
                            +{repo.topics.length - 3}
                          </Badge>
                        )}
                      </div>

                      {/* 添加匹配原因展示区域 - 仅在AI搜索且有匹配原因时显示 */}
                      {activeTab === 'ai' && repo.matchReason && <MatchReasonCard matchReason={repo.matchReason} />}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* 无限滚动加载指示器 - 修改为串行加载状态指示器 */}
              {shouldShowInfiniteLoader() && (
                <div ref={loaderRef} className='flex justify-center items-center p-4 mt-6'>
                  {isLoadingMore ? (
                    <div className='flex items-center gap-2'>
                      <Loader2 className='h-5 w-5 animate-spin' />
                      <span>{t('search.loadingMore')}</span>
                    </div>
                  ) : (
                    <div className='h-10'></div> // 保留空白区域作为加载指示器的位置
                  )}
                </div>
              )}
            </>
          ) : isLoadingMore ? (
            // 加载更多状态单独显示
            <div className='flex justify-center items-center p-6'>
              <Loader2 className='h-6 w-6 animate-spin mr-2' />
              <span>{t('search.loadingMore')}</span>
            </div>
          ) : searchTerm.trim().length > 0 &&
            // 搜索无结果状态 - 只在有错误状态且没有结果时显示
            ((activeTab === 'keyword' && keywordSearchError && keywordSearchResult.length === 0) ||
              (activeTab === 'ai' && aiSearchError && aiSearchResult.length === 0)) ? (
            // 搜索无结果状态
            <div className='text-center py-12'>
              <Search className='mx-auto h-12 w-12 text-gray-400 mb-4' />
              <h3 className='text-lg font-medium'>{t('search.noResults')}</h3>
              <p className='text-gray-500 mt-2'>{t('search.tryOther')}</p>
            </div>
          ) : (
            // 默认无结果状态（非搜索时）
            <div className='text-center py-12'>
              <Filter className='mx-auto h-12 w-12 text-gray-400 mb-4' />
              <h3 className='text-lg font-medium'>{t('search.noStarredRepos')}</h3>
              <p className='text-gray-500 mt-2'>{t('search.starSomeRepos')}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// 添加匹配原因卡片组件
const MatchReasonCard = ({ matchReason }: { matchReason: string }) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const t = useTranslations('Manage')

  return (
    <div className='mt-4'>
      <div
        className='flex items-center justify-between text-xs font-medium text-primary cursor-pointer hover:opacity-80 transition-opacity'
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className='flex items-center gap-1'>
          <Info size={14} />
          <span>{t('search.matchReason')}</span>
        </div>
        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </div>

      {isExpanded && (
        <div className='mt-2 text-xs text-gray-600 bg-muted/50 p-2 rounded border border-muted'>
          {matchReason.split('\n').map((line, i) => (
            <p key={i} className={i > 0 ? 'mt-1' : ''}>
              {line}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
