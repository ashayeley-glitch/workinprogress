import streamlit as st
import pandas as pd
import plotly.express as px
import time
import random

# Page Configuration
st.set_page_config(
    page_title="Quantum Flux | Visual Preview",
    page_icon="⚛️",
    layout="wide",
)

# Custom CSS for Industrial Retro-Futuristic Aesthetic
st.markdown("""
<style>
    :root {
      --bg-dark: #0B0F1A;
      --primary-neon: #3B82F6;
      --secondary-glow: #8B5CF6;
      --glass-bg: rgba(255, 255, 255, 0.03);
      --glass-border: rgba(255, 255, 255, 0.1);
    }
    
    .stApp {
        background-color: var(--bg-dark);
        color: #FFFFFF;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    
    /* Sidebar Styling */
    section[data-testid="stSidebar"] {
        background-color: rgba(17, 24, 39, 0.95);
        border-right: 1px solid var(--glass-border);
    }
    
    .stHeader {
        background: transparent;
    }
    
    /* Metrics Styling */
    [data-testid="stMetricValue"] {
        color: var(--primary-neon) !important;
        font-family: 'JetBrains Mono', monospace;
        font-weight: 700;
        text-shadow: 0 0 10px rgba(59, 130, 246, 0.3);
    }
    
    /* Glass Card Container */
    .glass-card {
        background: var(--glass-bg);
        padding: 1.5rem;
        border-radius: 12px;
        border: 1px solid var(--glass-border);
        backdrop-filter: blur(10px);
        margin-bottom: 1.5rem;
    }
    
    h1, h2, h3 {
        letter-spacing: -0.5px;
    }
    
    .highlight {
        color: var(--primary-neon);
        font-weight: bold;
    }
</style>
""", unsafe_allow_html=True)

# Helper for sidebar header
def sidebar_header():
    st.sidebar.markdown("""
    <div style="padding: 1rem 0;">
        <h1 style="font-size: 1.5rem; margin: 0;">QUANTUM <span style="color: #3B82F6;">FLUX</span></h1>
        <p style="font-size: 0.8rem; color: rgba(255,255,255,0.5); margin: 0;">Resource Levelling Agent</p>
    </div>
    """, unsafe_allow_html=True)

# Initialize Sidebar
sidebar_header()
st.sidebar.divider()
nav = st.sidebar.radio("Navigation", ["Dashboard Overview", "AI Optimizer", "System Health"])
st.sidebar.divider()
st.sidebar.info("Status: SYNC_READY")

# Mock Data (Mirroring React Services)
def get_mock_utilization():
    employees = ["Alex R.", "Sarah M.", "James K.", "Elena V.", "Mark S.", "Chris T."]
    data = []
    for emp in employees:
        util = random.randint(60, 95)
        zone = "over" if util > 85 else "optimal"
        data.append({"name": emp, "total_util_pct": util, "util_zone": zone})
    return pd.DataFrame(data)

# Main Views
if nav == "Dashboard Overview":
    st.markdown("### Workforce Overview")
    
    data = get_mock_utilization()
    avg_util = data["total_util_pct"].mean()
    over_count = len(data[data["util_zone"] == "over"])
    
    # KPI Row
    col1, col2, col3 = st.columns(3)
    with col1:
        st.markdown('<div class="glass-card">', unsafe_allow_html=True)
        st.metric("Total Employees", len(data), delta=None)
        st.markdown('</div>', unsafe_allow_html=True)
    with col2:
        st.markdown('<div class="glass-card">', unsafe_allow_html=True)
        st.metric("Avg Utilization", f"{avg_util:.1f}%", delta="+1.2%")
        st.markdown('</div>', unsafe_allow_html=True)
    with col3:
        st.markdown('<div class="glass-card">', unsafe_allow_html=True)
        st.metric("Critical Overload", over_count, delta=f"{over_count} Nodes", delta_color="inverse")
        st.markdown('</div>', unsafe_allow_html=True)

    # Chart Section
    st.markdown('<div class="glass-card">', unsafe_allow_html=True)
    st.markdown("#### Utilization by Resource")
    fig = px.bar(data, x='name', y='total_util_pct', 
                 color='util_zone',
                 color_discrete_map={'optimal': '#3B82F6', 'over': '#8B5CF6'},
                 labels={'total_util_pct': 'Utilization (%)', 'name': 'Resource'})
    
    fig.update_layout(
        plot_bgcolor='rgba(0,0,0,0)',
        paper_bgcolor='rgba(0,0,0,0)',
        font_color='#FFFFFF',
        xaxis=dict(showgrid=False),
        yaxis=dict(gridcolor='rgba(255,255,255,0.05)'),
        margin=dict(l=0, r=0, t=30, b=0)
    )
    st.plotly_chart(fig, use_container_width=True)
    st.markdown('</div>', unsafe_allow_html=True)

elif nav == "AI Optimizer":
    st.markdown("### Predictive AI Optimizer")
    
    with st.container():
        st.markdown('<div class="glass-card">', unsafe_allow_html=True)
        col_inp1, col_inp2 = st.columns(2)
        with col_inp1:
            st.slider("Max Utilization Threshold (%)", 50, 100, 85)
            st.multiselect("Skills Filter", ["React", "Python", "Rust", "TypeScript"], ["React", "Python"])
        with col_inp2:
            st.number_input("Target Team Size", 1, 10, 4)
            st.toggle("Heuristic Fallback", value=True)
        
        if st.button("Run AI Optimization Run", type="primary"):
            with st.spinner("Analyzing workforce clusters..."):
                time.sleep(1.5)
                st.toast("Syncing with core engine...")
                time.sleep(1)
                
                # Mock Result
                st.success("Optimization Complete")
                st.markdown("#### Recommended Team Structure")
                recs = [
                    {"name": "Sarah M.", "score": 98.2},
                    {"name": "James K.", "score": 94.5},
                    {"name": "Alex R.", "score": 89.1},
                    {"name": "Elena V.", "score": 88.4}
                ]
                for r in recs:
                    st.markdown(f"""
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 1rem; background: rgba(31, 41, 55, 0.5); border-radius: 4px; margin-bottom: 0.5rem;">
                        <span>{r['name']}</span>
                        <span style="color: #3B82F6; font-family: monospace;">{r['score']}</span>
                    </div>
                    """, unsafe_allow_html=True)
                
                st.markdown("""
                <p style="color: rgba(255,255,255,0.6); font-style: italic; margin-top: 1rem;">
                    AI Narrative: Sarah M. and James K. show the highest synergy for React-based industrial projects. 
                    Redistributing Alex R. from legacy maintenance reduces burnout risk across the cluster.
                </p>
                """, unsafe_allow_html=True)
        st.markdown('</div>', unsafe_allow_html=True)

else:
    st.markdown("### System Health Telemetry")
    st.info("Direct connection to Quantum Flux Core established.")
    
    cols = st.columns(3)
    cols[0].json({"node": "ALFA-01", "status": "UP", "load": 0.45})
    cols[1].json({"node": "BETA-02", "status": "UP", "load": 0.12})
    cols[2].json({"node": "OMEGA-SYNC", "status": "SYNC", "load": 0.88})
