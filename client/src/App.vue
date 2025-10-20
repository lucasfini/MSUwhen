<template>
  <div class="container">
    <div id="nav">
      <div class="nav-center">
        <!-- Changed to be mobile-friendly with flex column layout -->
        <div id="logo" @click="handleLogoClick">
          <img src="./assets/MSU.png" alt="MSU Logo" class="logo-image">
          <div class="logo-text">MSU When2meet</div>
        </div>
      </div>
    </div>
    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </div>
</template>

<script>
import { useRouter } from 'vue-router';

export default {
  setup() {
    const router = useRouter();

    const handleLogoClick = async () => {
      // If we're already on home page, reload
      if (router.currentRoute.value.path === '/') {
        window.location.reload();
      } else {
        // Navigate to home and then reload
        await router.push('/');
        window.location.reload();
      }
    };

    return {
      handleLogoClick
    };
  }
}
</script>

<style lang="scss">
* {
  margin: 0;
  padding: 0;
  font-size: 16px;
}
html,
body {
  height: 100%;
  font-family: "Poppins", sans-serif;
  background-color: #f6f7f9;
}
.container {
  width: 90%; /* Changed from 80% to 90% for better mobile display */
  max-width: 1200px; /* Added max-width for large screens */
  margin: 0 auto;
  padding: 0 10px; /* Added padding for mobile */
}

.background {
  position: sticky;
  height: 100vh;
  z-index: -100;
  background-color: blue;
}

#nav {
  position: relative;
  z-index: 1;
  padding-top: 10px;
  padding-bottom: 10px; /* Added padding bottom */
  display: flex;
  justify-content: center; /* Center the navigation */
  align-items: center;
  
  .nav-center {
    display: flex;
    justify-content: center;
    width: 100%;
  }

  a {
    color: #494949;
    text-decoration: none;
    margin-left: 20px;
    font-size: 16px;
    &:hover {
      text-decoration: underline;
    }
  }

  #logo {
    display: flex;
    flex-direction: column; /* Stack vertically */
    align-items: center; /* Center horizontally */
    text-align: center;
    cursor: pointer;
    
    .logo-image {
      height: 120px;
      margin-bottom: 8px; /* Space between logo and text */
    }
    
    .logo-text {
      color: black;
      font-size: 45px; /* Slightly smaller for mobile */
      font-family: "Shrikhand", cursive;
      text-decoration: none;
    }
  }

  .second-nav {
    a {
      padding: 5px 15px;
      border-radius: 30px;
      background-color: #f6c467;
      text-decoration: none;
      transition: 0.2s ease-in;
      &:hover {
        background-color: #f7ac21;
      }
    }
  }
}

/* Media queries for responsive design */
@media (max-width: 768px) {
  .container {
    width: 95%;
  }
  
  #nav #logo .logo-text {
    font-size: 24px; /* Even smaller text on mobile */
  }
  
  #nav #logo .logo-image {
    height: 50px; /* Slightly smaller logo on mobile */
  }
}

@media (max-width: 480px) {
  .container {
    width: 100%;
  }
  
  #nav #logo .logo-text {
    font-size: 20px; /* Smallest text on very small devices */
  }
  
  #nav #logo .logo-image {
    height: 45px; /* Smallest logo on very small devices */
  }
}

.drop-shadow {
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
  transition: 0.2s ease-in-out;
  &:hover {
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
    transform: scale(1.02);
  }
}
</style>